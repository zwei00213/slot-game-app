'use client';

import React, { useEffect, useState } from 'react';
import {
  DEFAULT_GAME_SYMBOLS,
  GameVisualAudioConfig,
  SlotSymbolConfig,
  SpinTypeMode,
  loadGameSymbols,
  saveAudioSpinConfig,
} from '@/app/lib/symbol-config';
import {
  AFRICAN_BUFFALO_SYMBOLS,
  AFRICAN_BUFFALO_THEME,
} from '@/app/lib/buffalo-game-config';
import { slotSound } from '@/app/lib/sound-engine';

type SmoothSlotBoardProps = {
  gameId?: string;
  gameTitle: string;
  denomCode: string;
  betAmount: number;
  balance: number;
  ingot: number;
  spins: number;
  lastWin: number;
  winMultiplierSetting?: number;
  audioSpinConfig: GameVisualAudioConfig;
  onUpdateAudioSpinConfig: (next: GameVisualAudioConfig) => void;
  onSpinComplete: (payload: {
    nextBal: number;
    nextSpins: number;
    nextWin: number;
    nextRes: 'BIG_WIN' | 'SUPER_WIN' | 'MEGA_WIN' | 'TRY_AGAIN';
    nextIngot: number;
    hitLineNos: number[];
  }) => void;
};

const PAYLINES_9: Array<{ lineNo: number; coords: Array<[number, number]> }> = [
  { lineNo: 1, coords: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4]] },
  { lineNo: 2, coords: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] },
  { lineNo: 3, coords: [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4]] },
  { lineNo: 4, coords: [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4]] },
  { lineNo: 5, coords: [[2, 0], [1, 1], [0, 2], [1, 3], [2, 4]] },
  { lineNo: 6, coords: [[1, 0], [0, 1], [0, 2], [0, 3], [1, 4]] },
  { lineNo: 7, coords: [[1, 0], [2, 1], [2, 2], [2, 3], [1, 4]] },
  { lineNo: 8, coords: [[0, 0], [0, 1], [1, 2], [2, 3], [2, 4]] },
  { lineNo: 9, coords: [[2, 0], [2, 1], [1, 2], [0, 3], [0, 4]] },
];

export default function SmoothSlotBoard({
  gameId,
  gameTitle,
  denomCode,
  betAmount,
  balance,
  ingot,
  spins,
  lastWin,
  winMultiplierSetting,
  audioSpinConfig,
  onUpdateAudioSpinConfig,
  onSpinComplete,
}: SmoothSlotBoardProps) {
  const isAfricanBuffalo = gameId === 'african-buffalo';

  const initialPool = isAfricanBuffalo
    ? AFRICAN_BUFFALO_SYMBOLS
    : DEFAULT_GAME_SYMBOLS;

  const [symbols, setSymbols] = useState<SlotSymbolConfig[]>(initialPool);
  const [isSpinning, setIsSpinning] = useState(false);
  const [stoppedCols, setStoppedCols] = useState<boolean[]>([
    true,
    true,
    true,
    true,
    true,
  ]);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [hitLines, setHitLines] = useState<number[]>([]);
  const [bannerText, setBannerText] = useState<string>('');

  useEffect(() => {
    if (isAfricanBuffalo) {
      setSymbols(AFRICAN_BUFFALO_SYMBOLS);
    } else {
      const saved = loadGameSymbols();
      setSymbols(saved.length > 0 ? saved : DEFAULT_GAME_SYMBOLS);
    }
  }, [isAfricanBuffalo]);

  useEffect(() => {
    slotSound.setEnabled(audioSpinConfig.soundEnabled);
  }, [audioSpinConfig.soundEnabled]);

  const buildColumns = (
    seed: number,
    pool: SlotSymbolConfig[]
  ): SlotSymbolConfig[][] => {
    const safePool = pool.length > 0 ? pool : initialPool;
    return [0, 1, 2, 3, 4].map((colIdx) => {
      const baseIdx = (seed * (colIdx + 2) + colIdx * 3) % safePool.length;
      return [0, 1, 2].map(
        (rowIdx) => safePool[(baseIdx + rowIdx) % safePool.length]
      );
    });
  };

  const [displayCols, setDisplayCols] = useState<SlotSymbolConfig[][]>(() =>
    buildColumns(spins, initialPool)
  );

  useEffect(() => {
    if (!isSpinning) {
      setDisplayCols(buildColumns(spins, symbols));
    }
  }, [spins, symbols, isSpinning]);

  const evaluateGrid = (
    cols: SlotSymbolConfig[][],
    pool: SlotSymbolConfig[]
  ) => {
    const grid = [0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => cols[c][r]));
    const wildId = isAfricanBuffalo
      ? AFRICAN_BUFFALO_THEME.wildSymbolId
      : pool[0]?.id ?? 'buffalo-wild';
    const scatterId = isAfricanBuffalo
      ? AFRICAN_BUFFALO_THEME.scatterSymbolId
      : pool[1]?.id ?? 'sunset-scatter';

    let totalMult = 0;
    let maxStreak = 0;
    let winningLinesCount = 0;
    const hitLineNos: number[] = [];
    const cells = new Set<string>();

    for (const pl of PAYLINES_9) {
      const lineSyms = pl.coords.map(([r, c]) => grid[r][c]);
      const nonWild = lineSyms.find(
        (s) => s.id !== wildId && s.id !== scatterId
      );
      const targetSym = nonWild || lineSyms[0];

      let matchCount = 0;
      for (const sym of lineSyms) {
        if (sym.id === targetSym.id || sym.id === wildId) {
          matchCount++;
        } else {
          break;
        }
      }

      if (matchCount >= 3) {
        winningLinesCount++;
        maxStreak = Math.max(maxStreak, matchCount);
        hitLineNos.push(pl.lineNo);

        for (let i = 0; i < matchCount; i++) {
          const [r, c] = pl.coords[i];
          cells.add(`${r}-${c}`);
        }

        if (matchCount === 5) totalMult += targetSym.basePay5;
        else if (matchCount === 4) totalMult += targetSym.basePay4;
        else totalMult += targetSym.basePay3;
      }
    }

    let scatterCount = 0;
    let wildCount = 0;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        const cellId = grid[r][c].id;
        if (cellId === scatterId) {
          scatterCount++;
          cells.add(`${r}-${c}`);
        }
        if (cellId === wildId) {
          wildCount++;
        }
      }
    }

    const scatterBonus = scatterCount >= 3 ? scatterCount * 2 : 0;
    const rawTotalMult = totalMult + scatterBonus;
    const boostedMult =
      isAfricanBuffalo && winningLinesCount > 0 && wildCount > 0
        ? Math.round(rawTotalMult * AFRICAN_BUFFALO_THEME.wildLineBonusMult)
        : rawTotalMult;

    return {
      totalMult: boostedMult,
      maxStreak,
      winningLinesCount,
      hitLineNos,
      cells,
      scatterCount,
      wildCount,
    };
  };

  const handleToggleSound = () => {
    const nextEnabled = !audioSpinConfig.soundEnabled;
    const nextCfg = { ...audioSpinConfig, soundEnabled: nextEnabled };
    slotSound.setEnabled(nextEnabled);
    onUpdateAudioSpinConfig(nextCfg);
    saveAudioSpinConfig(nextCfg);
    if (nextEnabled) slotSound.tap();
  };

  const handleChangeSpinType = (nextType: SpinTypeMode) => {
    const durationMap: Record<SpinTypeMode, number> = {
      turbo: 420,
      'smooth-drop': 680,
      staggered: 850,
    };
    const nextCfg: GameVisualAudioConfig = {
      ...audioSpinConfig,
      spinType: nextType,
      spinDurationMs: durationMap[nextType],
    };
    onUpdateAudioSpinConfig(nextCfg);
    saveAudioSpinConfig(nextCfg);
    slotSound.tap();
  };

  const triggerSpin = () => {
    if (isSpinning || balance < betAmount) return;

    setIsSpinning(true);
    setWinningCells(new Set());
    setHitLines([]);
    setBannerText(
      isAfricanBuffalo ? 'BUFFALO STAMPEDE SPINNING...' : 'REELS SPINNING...'
    );
    setStoppedCols([false, false, false, false, false]);
    slotSound.spinStart();

    const pool = symbols.length > 0 ? symbols : initialPool;
    const nextSpins = spins + 1;
    const finalCols = buildColumns(nextSpins, pool);

    const intervalMs = audioSpinConfig.spinType === 'turbo' ? 55 : 75;
    const spinnerTimer = window.setInterval(() => {
      setDisplayCols((prev) =>
        prev.map((col, cIdx) => {
          if (stoppedCols[cIdx]) return finalCols[cIdx];
          return [0, 1, 2].map(
            () => pool[Math.floor(Math.random() * pool.length)]
          );
        })
      );
    }, intervalMs);

    const stepDelay =
      audioSpinConfig.spinType === 'turbo'
        ? 65
        : audioSpinConfig.spinType === 'smooth-drop'
        ? 95
        : 145;

    [0, 1, 2, 3, 4].forEach((cIdx) => {
      window.setTimeout(() => {
        setDisplayCols((prev) => {
          const copy = [...prev];
          copy[cIdx] = finalCols[cIdx];
          return copy;
        });
        setStoppedCols((prev) => {
          const copy = [...prev];
          copy[cIdx] = true;
          return copy;
        });
        slotSound.reelStop(cIdx);
      }, stepDelay * (cIdx + 1));
    });

    const totalTime = stepDelay * 5 + 140;
    window.setTimeout(() => {
      window.clearInterval(spinnerTimer);
      setDisplayCols(finalCols);
      setStoppedCols([true, true, true, true, true]);

      const evalRes = evaluateGrid(finalCols, pool);
      const mult =
        typeof winMultiplierSetting === 'number' && winMultiplierSetting > 0
          ? evalRes.totalMult > 0
            ? Math.max(evalRes.totalMult, winMultiplierSetting)
            : winMultiplierSetting
          : evalRes.totalMult;

      let nextRes: 'BIG_WIN' | 'SUPER_WIN' | 'MEGA_WIN' | 'TRY_AGAIN' =
        'TRY_AGAIN';
      let ingotBonus = 0;

      if (evalRes.maxStreak >= 5 || evalRes.totalMult >= 15) {
        nextRes = 'MEGA_WIN';
        ingotBonus = 1;
      } else if (evalRes.maxStreak === 4 || evalRes.totalMult >= 6) {
        nextRes = 'SUPER_WIN';
      } else if (evalRes.winningLinesCount > 0 || evalRes.scatterCount >= 3) {
        nextRes = 'BIG_WIN';
      }

      const payout = evalRes.totalMult > 0 ? betAmount * mult : 0;
      const nextBal = Math.max(0, balance - betAmount + payout);
      const nextIngot = ingot + ingotBonus;

      if (payout > 0) {
        setWinningCells(evalRes.cells);
        setHitLines(evalRes.hitLineNos);
        const wildTag =
          isAfricanBuffalo && evalRes.wildCount > 0
            ? ` • 🌅 WILD x${AFRICAN_BUFFALO_THEME.wildLineBonusMult}`
            : '';
        setBannerText(
          `${nextRes.replace('_', ' ')}! +$${payout.toLocaleString()}${wildTag}`
        );
        slotSound.win();
      } else {
        setBannerText('TRY AGAIN');
      }

      setIsSpinning(false);
      onSpinComplete({
        nextBal,
        nextSpins,
        nextWin: payout,
        nextRes,
        nextIngot,
        hitLineNos: evalRes.hitLineNos,
      });
    }, totalTime);
  };

  return (
    <div
      className={`w-full max-w-5xl h-full rounded-2xl p-2 shadow-2xl flex flex-col justify-between gap-1.5 ${
        isAfricanBuffalo
          ? AFRICAN_BUFFALO_THEME.boardShellClass
          : 'bg-[#240308]/95 border-2 border-amber-400'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5 shrink-0 px-1">
        <div className="text-[11px] font-black text-amber-300 truncate">
          {isAfricanBuffalo
            ? `${AFRICAN_BUFFALO_THEME.headerBadgeText} • ${gameTitle}`
            : `${gameTitle} • DENOM ${denomCode} • 9-LINE 5x3`}
          {hitLines.length > 0 ? ` • LINES: ${hitLines.join(',')}` : ''}
        </div>

        <div className="flex items-center gap-1.5">
          {(['staggered', 'smooth-drop', 'turbo'] as SpinTypeMode[]).map(
            (mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleChangeSpinType(mode)}
                className={`px-2 py-0.5 rounded text-[9px] font-black uppercase border transition ${
                  audioSpinConfig.spinType === mode
                    ? 'bg-amber-400 text-black border-amber-200'
                    : 'bg-black/70 text-amber-200 border-amber-500/40'
                }`}
              >
                {mode}
              </button>
            )
          )}

          <button
            type="button"
            onClick={handleToggleSound}
            className="px-2 py-0.5 rounded bg-black/75 border border-emerald-400/60 text-[9px] font-black text-emerald-300"
          >
            {audioSpinConfig.soundEnabled ? '🔊 SOUND' : '🔇 MUTE'}
          </button>

          <span className="text-[10px] font-bold text-amber-200">
            SPINS: {spins}
          </span>
        </div>
      </div>

      {(bannerText || lastWin > 0) && (
        <div className="py-0.5 px-3 rounded-lg bg-amber-400/15 border border-amber-400/50 text-amber-200 font-black text-[11px] text-center tracking-wide shrink-0">
          {bannerText || `WIN: +$${lastWin.toLocaleString()}`}
        </div>
      )}

      <div className="flex-1 w-full grid grid-cols-5 gap-1 bg-black/85 border-2 border-amber-500/75 rounded-xl p-1.5 min-h-0 overflow-hidden">
        {displayCols.map((colCells, cIdx) => (
          <div
            key={`col-${cIdx}`}
            className={`grid grid-rows-3 gap-1 min-h-0 transition-transform duration-150 ${
              isSpinning && !stoppedCols[cIdx] ? 'scale-[0.985]' : 'scale-100'
            }`}
          >
            {colCells.map((cell, rIdx) => {
              const isWin = winningCells.has(`${rIdx}-${cIdx}`);
              return (
                <div
                  key={`cell-${cIdx}-${rIdx}`}
                  className={`bg-gradient-to-b ${cell.accent} border ${
                    isWin ? 'border-yellow-300 ring-1 ring-amber-300' : cell.border
                  } rounded-lg flex flex-col items-center justify-center px-1 min-h-0 overflow-hidden`}
                >
                  {cell.imageUrl ? (
                    <img
                      src={cell.imageUrl}
                      alt={cell.label}
                      className={`w-8 h-8 sm:w-10 sm:h-10 object-contain drop-shadow ${
                        isWin ? 'animate-bounce' : ''
                      }`}
                    />
                  ) : (
                    <span
                      className={`text-xl sm:text-2xl leading-none drop-shadow ${
                        isWin ? 'animate-bounce' : ''
                      }`}
                    >
                      {cell.emoji}
                    </span>
                  )}
                  <span className="text-[8px] font-black text-amber-100/85 tracking-wider mt-0.5 truncate">
                    {cell.label}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0">
        <button
          type="button"
          disabled={isSpinning || balance < betAmount}
          onClick={triggerSpin}
          className="px-5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-400 text-black font-black text-xs transition"
        >
          {isSpinning
            ? 'SPINNING...'
            : balance >= betAmount
            ? '⚡ SMOOTH SPIN'
            : 'BALANCE LOW'}
        </button>
      </div>
    </div>
  );
}