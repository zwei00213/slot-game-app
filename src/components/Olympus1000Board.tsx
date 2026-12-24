'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type SymbolId =
  | 'crown'
  | 'hourglass'
  | 'ring'
  | 'cup'
  | 'red'
  | 'purple'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'scatter';

interface Olympus1000BoardProps {
  roomName: string;
  denomCode: string;
  betAmount: number;
  coins: number;
  onCoinsChange: React.Dispatch<React.SetStateAction<number>>;
  onBackToRooms: () => void;
  onBackToLobby: () => void;
}

const COLS = 6;
const ROWS = 5;
const TOTAL_CELLS = COLS * ROWS;

// နောက်မှ Cloudinary/PNG URL များ ထည့်ရန် map (ဗလာထားလျှင် emoji fallback ပြမည်)
const SYMBOL_IMAGE_URLS: Record<SymbolId, string> = {
  crown: '',
  hourglass: '',
  ring: '',
  cup: '',
  red: '',
  purple: '',
  yellow: '',
  green: '',
  blue: '',
  scatter: '',
};

const PAYTABLE: Record<Exclude<SymbolId, 'scatter'>, [number, number, number]> = {
  crown: [200, 500, 1000],
  hourglass: [50, 200, 500],
  ring: [40, 100, 300],
  cup: [30, 40, 240],
  red: [20, 30, 200],
  purple: [16, 24, 160],
  yellow: [10, 20, 100],
  green: [8, 18, 80],
  blue: [5, 15, 40],
};

const MULTIPLIER_VALUES = [
  2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 50, 100, 250, 500, 1000,
];

const SYMBOL_META: Record<
  SymbolId,
  { label: string; glyph: string; ring: string; bg: string }
> = {
  crown: { label: 'Crown', glyph: '👑', ring: 'border-amber-300', bg: 'from-amber-500/30 to-rose-900/60' },
  hourglass: { label: 'Hourglass', glyph: '⏳', ring: 'border-emerald-300', bg: 'from-emerald-500/30 to-slate-900/60' },
  ring: { label: 'Ring', glyph: '💍', ring: 'border-pink-300', bg: 'from-pink-500/30 to-purple-950/60' },
  cup: { label: 'Chalice', glyph: '🏆', ring: 'border-yellow-300', bg: 'from-yellow-500/30 to-indigo-950/60' },
  red: { label: 'Red Gem', glyph: '♦️', ring: 'border-red-400', bg: 'from-red-500/30 to-stone-950/60' },
  purple: { label: 'Purple Gem', glyph: '🔻', ring: 'border-fuchsia-400', bg: 'from-fuchsia-500/30 to-purple-950/60' },
  yellow: { label: 'Yellow Gem', glyph: '⬡', ring: 'border-amber-300', bg: 'from-amber-400/30 to-stone-950/60' },
  green: { label: 'Green Gem', glyph: '▲', ring: 'border-lime-400', bg: 'from-lime-500/30 to-emerald-950/60' },
  blue: { label: 'Blue Gem', glyph: '🔷', ring: 'border-sky-300', bg: 'from-sky-500/30 to-blue-950/60' },
  scatter: { label: 'Scatter', glyph: '⚡', ring: 'border-yellow-200', bg: 'from-yellow-300/40 to-amber-900/70' },
};

const POOL_NO_SCATTER: Exclude<SymbolId, 'scatter'>[] = [
  'crown',
  'hourglass',
  'ring',
  'cup',
  'red',
  'purple',
  'yellow',
  'green',
  'blue',
];

function randomSymbol(anteActive: boolean): SymbolId {
  const scatterChance = anteActive ? 0.09 : 0.055;
  if (Math.random() < scatterChance) return 'scatter';
  return POOL_NO_SCATTER[Math.floor(Math.random() * POOL_NO_SCATTER.length)];
}

function createInitialGrid(): SymbolId[] {
  return Array.from({ length: TOTAL_CELLS }, () => randomSymbol(false));
}

function getSymbolPayout(sym: Exclude<SymbolId, 'scatter'>, count: number): number {
  const [p8, p10, p12] = PAYTABLE[sym];
  if (count >= 12) return p12;
  if (count >= 10) return p10;
  if (count >= 8) return p8;
  return 0;
}

function getScatterPayout(count: number): number {
  if (count >= 6) return 2000;
  if (count === 5) return 100;
  if (count === 4) return 60;
  return 0;
}

function rollMultiplierMap(grid: SymbolId[], isFreeSpin: boolean): Record<number, number> {
  const map: Record<number, number> = {};
  const chance = isFreeSpin ? 0.16 : 0.07;
  grid.forEach((sym, idx) => {
    if (sym !== 'scatter' && Math.random() < chance) {
      map[idx] = MULTIPLIER_VALUES[Math.floor(Math.random() * MULTIPLIER_VALUES.length)];
    }
  });
  return map;
}

export const Olympus1000Board: React.FC<Olympus1000BoardProps> = ({
  roomName,
  denomCode,
  betAmount,
  coins,
  onCoinsChange,
  onBackToRooms,
  onBackToLobby,
}) => {
  const [grid, setGrid] = useState<SymbolId[]>(() => createInitialGrid());
  const [multipliers, setMultipliers] = useState<Record<number, number>>({});
  const [winningIndices, setWinningIndices] = useState<Set<number>>(new Set());
  const [betMultiplier, setBetMultiplier] = useState<number>(betAmount || 50);
  const [anteBet, setAnteBet] = useState<boolean>(false);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [spinningCols, setSpinningCols] = useState<boolean[]>(() => Array(COLS).fill(false));
  const [dropCycle, setDropCycle] = useState<number>(0);
  const [dropMode, setDropMode] = useState<'none' | 'spin' | 'tumble'>('none');
  const [lastWin, setLastWin] = useState<number>(0);
  const [tumbleStep, setTumbleStep] = useState<number>(0);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState<number>(0);
  const [totalFreeMultiplier, setTotalFreeMultiplier] = useState<number>(0);
  const [showRules, setShowRules] = useState<boolean>(false);
  const [rulesPage, setRulesPage] = useState<number>(0);
  const [bannerText, setBannerText] = useState<string>('HIT ORB TO MULTIPLY TUMBLE WIN');

  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const effectiveBet = useMemo(
    () => (anteBet ? Math.round(betMultiplier * 1.25) : betMultiplier),
    [anteBet, betMultiplier]
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, []);

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const renderSymbolArtwork = (sym: SymbolId, sizeClass = 'text-xl sm:text-3xl') => {
    const url = SYMBOL_IMAGE_URLS[sym];
    if (url) {
      return (
        <img
          src={url}
          alt={SYMBOL_META[sym].label}
          draggable={false}
          className="w-[82%] h-[82%] object-contain pointer-events-none select-none drop-shadow"
        />
      );
    }
    return <span className={`${sizeClass} leading-none drop-shadow`}>{SYMBOL_META[sym].glyph}</span>;
  };

  const runSpin = useCallback(async () => {
    if (isSpinning) return;

    const inFreeSpins = freeSpinsLeft > 0;
    const cost = inFreeSpins ? 0 : effectiveBet;

    if (!inFreeSpins) {
      if (coins < cost) {
        setBannerText('လက်ကျန်ငွေ မလုံလောက်ပါ — ဖြည့်ပါ');
        setAutoSpin(false);
        return;
      }
      onCoinsChange((c) => Math.max(0, c - cost));
    } else {
      setFreeSpinsLeft((f) => Math.max(0, f - 1));
    }

    setIsSpinning(true);
    setWinningIndices(new Set());
    setTumbleStep(0);
    setLastWin(0);
    setDropMode('spin');
    setSpinningCols(Array(COLS).fill(true));
    setBannerText(inFreeSpins ? 'FREE SPINS CASCADING...' : 'CASCADING REELS...');

    // Fast vertical reel shuffle while columns cascade
    const shuffleTimer = setInterval(() => {
      if (!isMountedRef.current) return;
      setGrid((prev) => {
        const next = [...prev];
        for (let col = 0; col < COLS; col++) {
          for (let row = 0; row < ROWS; row++) {
            next[row * COLS + col] = randomSymbol(anteBet);
          }
        }
        return next;
      });
    }, 85);

    // Stop columns one by one from left to right (vertical cascade feel)
    const targetGrid = Array.from({ length: TOTAL_CELLS }, () => randomSymbol(anteBet));
    const targetMults = rollMultiplierMap(targetGrid, inFreeSpins);

    for (let col = 0; col < COLS; col++) {
      await sleep(140);
      if (!isMountedRef.current) {
        clearInterval(shuffleTimer);
        return;
      }
      setSpinningCols((prev) => {
        const copy = [...prev];
        copy[col] = false;
        return copy;
      });
      setGrid((prev) => {
        const next = [...prev];
        for (let row = 0; row < ROWS; row++) {
          const idx = row * COLS + col;
          next[idx] = targetGrid[idx];
        }
        return next;
      });
    }

    clearInterval(shuffleTimer);
    setDropCycle((c) => c + 1);
    setMultipliers(targetMults);

    let currentGrid = targetGrid;
    let currentMults = targetMults;
    let sequenceBaseWin = 0;
    let sequenceMultSum = 0;
    let step = 0;
    let scatterRetrigger = 0;

    while (isMountedRef.current) {
      step += 1;
      setTumbleStep(step);

      const counts: Partial<Record<SymbolId, number[]>> = {};
      currentGrid.forEach((sym, idx) => {
        if (!counts[sym]) counts[sym] = [];
        counts[sym]!.push(idx);
      });

      const winSet = new Set<number>();
      let stepWin = 0;

      (Object.keys(PAYTABLE) as Exclude<SymbolId, 'scatter'>[]).forEach((sym) => {
        const idxs = counts[sym] ?? [];
        const payout = getSymbolPayout(sym, idxs.length);
        if (payout > 0) {
          stepWin += payout * (effectiveBet / 50);
          idxs.forEach((i) => winSet.add(i));
        }
      });

      const scatterIdxs = counts.scatter ?? [];
      const scatterPay = getScatterPayout(scatterIdxs.length);
      if (scatterPay > 0) {
        stepWin += scatterPay * (effectiveBet / 50);
        scatterIdxs.forEach((i) => winSet.add(i));
      }

      if (step === 1 && scatterIdxs.length >= 4) {
        if (!inFreeSpins) {
          setFreeSpinsLeft(15);
          setTotalFreeMultiplier(0);
          setBannerText('4+ SCATTER! 15 FREE SPINS AWARDED');
        } else if (scatterIdxs.length >= 3) {
          scatterRetrigger += 5;
          setBannerText('3+ SCATTER! +5 FREE SPINS');
        }
      } else if (inFreeSpins && scatterIdxs.length >= 3 && step === 1) {
        scatterRetrigger += 5;
      }

      if (winSet.size === 0) break;

      sequenceBaseWin += stepWin;
      const visibleMults = Array.from(winSet).reduce(
        (acc, idx) => acc + (currentMults[idx] ?? 0),
        0
      );
      sequenceMultSum += visibleMults;

      setWinningIndices(winSet);
      setBannerText(`TUMBLE #${step} WIN: ${Math.round(stepWin)}`);
      await sleep(520);

      // Tumble: survivors fall & new symbols drop column-by-column from top
      const nextGrid = [...currentGrid];
      for (let col = 0; col < COLS; col++) {
        const colSurvivors: SymbolId[] = [];
        for (let row = ROWS - 1; row >= 0; row--) {
          const idx = row * COLS + col;
          if (!winSet.has(idx)) {
            colSurvivors.push(currentGrid[idx]);
          }
        }
        const needed = ROWS - colSurvivors.length;
        const fresh = Array.from({ length: needed }, () => randomSymbol(anteBet));
        const combinedTopToBottom = [...fresh.reverse(), ...colSurvivors.reverse()];
        for (let row = 0; row < ROWS; row++) {
          nextGrid[row * COLS + col] = combinedTopToBottom[row];
        }
      }

      currentGrid = nextGrid;
      currentMults = rollMultiplierMap(currentGrid, inFreeSpins);
      setWinningIndices(new Set());
      setDropMode('tumble');
      setDropCycle((c) => c + 1);
      setGrid(currentGrid);
      setMultipliers(currentMults);
      await sleep(340);
    }

    let finalWin = Math.round(sequenceBaseWin);
    if (sequenceBaseWin > 0) {
      if (inFreeSpins) {
        const nextTotalMult = totalFreeMultiplier + sequenceMultSum;
        setTotalFreeMultiplier(nextTotalMult);
        const factor = Math.max(1, nextTotalMult);
        finalWin = Math.round(sequenceBaseWin * factor);
      } else if (sequenceMultSum > 0) {
        finalWin = Math.round(sequenceBaseWin * sequenceMultSum);
      }
      onCoinsChange((c) => c + finalWin);
      setLastWin(finalWin);
      setBannerText(`TOTAL WIN: ${finalWin}`);
    } else {
      setBannerText('HIT ORB TO MULTIPLY TUMBLE WIN');
    }

    if (scatterRetrigger > 0) {
      setFreeSpinsLeft((f) => f + scatterRetrigger);
    }

    setSpinningCols(Array(COLS).fill(false));
    setIsSpinning(false);
  }, [isSpinning, freeSpinsLeft, effectiveBet, coins, onCoinsChange, anteBet, totalFreeMultiplier]);

  useEffect(() => {
    if (!autoSpin || isSpinning) return;
    autoTimerRef.current = setTimeout(() => {
      runSpin();
    }, 650);
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [autoSpin, isSpinning, runSpin]);

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col justify-between select-none text-white overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, #5b8df6 0%, #98b7f5 35%, #e8cfa0 72%, #8a5624 100%)',
      }}
    >
      <style>{`
        @keyframes olympusColDrop {
          0% { transform: translateY(-135%) scale(0.96); opacity: 0.25; }
          72% { transform: translateY(7%) scale(1.02); opacity: 1; }
          100% { transform: translateY(0%) scale(1); opacity: 1; }
        }
        @keyframes olympusTumbleDrop {
          0% { transform: translateY(-85%); opacity: 0.45; }
          75% { transform: translateY(5%); opacity: 1; }
          100% { transform: translateY(0%); opacity: 1; }
        }
        @keyframes olympusReelBlur {
          0% { transform: translateY(-14%); }
          50% { transform: translateY(14%); }
          100% { transform: translateY(-14%); }
        }
        .olympus-col-drop {
          animation: olympusColDrop 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .olympus-tumble-drop {
          animation: olympusTumbleDrop 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .olympus-reel-blur {
          animation: olympusReelBlur 0.14s linear infinite;
        }
      `}</style>

      <header className="h-[48px] px-2 sm:px-4 flex items-center justify-between bg-gradient-to-b from-[#3c085c] via-[#6e128a] to-[#2e0547] border-b-2 border-amber-400 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToLobby}
            className="w-9 h-8 rounded-md bg-gradient-to-b from-amber-300 to-amber-600 border border-amber-100 text-stone-950 font-black text-sm shadow active:scale-95"
            title="Lobby"
          >
            🏠
          </button>
          <button
            type="button"
            onClick={onBackToRooms}
            className="px-2.5 py-1 rounded bg-black/50 border border-amber-400/60 text-[11px] font-bold text-amber-200"
          >
            {roomName}
          </button>
        </div>

        <div className="flex items-center gap-4 sm:gap-8 text-center">
          <div>
            <div className="text-[10px] text-amber-200 font-bold">လက်ကျန်ငွေ</div>
            <div className="text-sm font-black text-amber-300 tabular-nums">🪙 {coins}</div>
          </div>
          <div>
            <div className="text-[10px] text-amber-200 font-bold">ကြေး</div>
            <div className="text-sm font-black text-white tabular-nums">{effectiveBet}</div>
          </div>
          <div>
            <div className="text-[10px] text-amber-200 font-bold">အနိုင်ရရှိသည်</div>
            <div className="text-sm font-black text-emerald-300 tabular-nums">{lastWin}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setRulesPage(0);
            setShowRules(true);
          }}
          className="w-9 h-8 rounded-full bg-gradient-to-b from-sky-300 to-sky-700 border border-white text-white font-black text-sm shadow active:scale-95"
          title="Rules"
        >
          ⚙
        </button>
      </header>

      <main className="flex-1 min-h-0 px-2 sm:px-4 py-1.5 flex items-center justify-center gap-2 sm:gap-3">
        <div className="hidden sm:flex flex-col items-center gap-2 w-[82px] shrink-0">
          <button
            type="button"
            onClick={() => setAnteBet((a) => !a)}
            className={`w-full rounded-xl p-2 border-2 text-center shadow transition ${
              anteBet
                ? 'bg-gradient-to-b from-emerald-500 to-emerald-900 border-lime-300'
                : 'bg-gradient-to-b from-[#3d0a52] to-[#190324] border-amber-400/80'
            }`}
          >
            <div className="text-[10px] font-black text-amber-300">ANTE BET</div>
            <div className="text-xs font-black text-white mt-0.5">
              {anteBet ? 'ON (+25%)' : 'OFF'}
            </div>
          </button>

          {freeSpinsLeft > 0 && (
            <div className="w-full rounded-xl p-2 bg-black/75 border border-amber-300 text-center">
              <div className="text-[9px] text-amber-300 font-bold">FREE SPINS</div>
              <div className="text-base font-black text-emerald-300">{freeSpinsLeft}</div>
              <div className="text-[9px] text-purple-200">MULT {totalFreeMultiplier}x</div>
            </div>
          )}
        </div>

        <div className="flex-1 max-w-[780px] h-full max-h-[430px] flex flex-col">
          <div className="text-center text-[11px] sm:text-xs font-black tracking-wide text-amber-950 bg-amber-200/85 border border-amber-500 rounded-t-lg py-0.5 shadow">
            {bannerText} {tumbleStep > 0 ? `• STEP ${tumbleStep}` : ''}
          </div>

          {/* 6 Vertical Columns (each column drops one by one) */}
          <div className="flex-1 min-h-0 rounded-b-xl border-[3px] border-amber-400 bg-gradient-to-b from-[#3b0954] via-[#260538] to-[#150221] p-1.5 sm:p-2 shadow-2xl grid grid-cols-6 gap-1 overflow-hidden">
            {Array.from({ length: COLS }, (_, col) => {
              const isColSpinning = spinningCols[col];
              const animClass = isColSpinning
                ? 'olympus-reel-blur'
                : dropMode === 'tumble'
                  ? 'olympus-tumble-drop'
                  : dropMode === 'spin'
                    ? 'olympus-col-drop'
                    : '';

              return (
                <div
                  key={`${col}-${dropCycle}-${isColSpinning ? 'spin' : 'stop'}`}
                  style={{
                    animationDelay: isColSpinning
                      ? `${col * 20}ms`
                      : dropMode === 'tumble'
                        ? `${col * 45}ms`
                        : `${col * 70}ms`,
                  }}
                  className={`grid grid-rows-5 gap-1 h-full ${animClass}`}
                >
                  {Array.from({ length: ROWS }, (_, row) => {
                    const idx = row * COLS + col;
                    const sym = grid[idx];
                    const meta = SYMBOL_META[sym];
                    const mult = multipliers[idx];
                    const isWin = winningIndices.has(idx);

                    return (
                      <div
                        key={idx}
                        className={`relative rounded-md bg-gradient-to-b ${meta.bg} border ${
                          isWin
                            ? 'border-yellow-200 ring-2 ring-amber-300 scale-[1.03]'
                            : `${meta.ring}/50`
                        } flex items-center justify-center transition-transform`}
                      >
                        {renderSymbolArtwork(sym)}
                        {mult && (
                          <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/85 border border-amber-300 text-[9px] sm:text-[10px] font-black text-amber-300 leading-tight">
                            {mult}x
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        <div className="hidden md:flex flex-col items-center justify-center w-[112px] shrink-0 text-center">
          <div className="px-2 py-1 rounded-lg bg-black/55 border border-amber-400 shadow">
            <div className="text-[10px] font-black text-amber-200">GATES OF</div>
            <div className="text-sm font-black text-amber-400 leading-none">OLYMPUS</div>
            <div className="text-2xl font-black text-yellow-300 leading-tight">1000</div>
          </div>
          <div className="mt-3 text-6xl drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]">⚡</div>
        </div>
      </main>

      <footer className="h-[54px] px-2 sm:px-4 flex items-center justify-between gap-2 bg-gradient-to-t from-[#240338] via-[#5c0c75] to-[#3b0652] border-t-2 border-amber-400 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setRulesPage(0);
              setShowRules(true);
            }}
            className="w-9 h-9 rounded-full bg-gradient-to-b from-cyan-400 to-blue-700 border border-white font-black text-sm shadow active:scale-95"
          >
            i
          </button>
          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setBetMultiplier((b) => Math.max(10, b - 10))}
            className="w-8 h-8 rounded-full bg-gradient-to-b from-sky-400 to-blue-800 border border-white font-black text-base shadow active:scale-95"
          >
            -
          </button>
          <div className="px-3 py-1 rounded bg-black/70 border border-amber-400/70 text-xs font-black text-amber-200 tabular-nums">
            {betMultiplier}
          </div>
          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setBetMultiplier((b) => Math.min(1000, b + 10))}
            className="w-8 h-8 rounded-full bg-gradient-to-b from-sky-400 to-blue-800 border border-white font-black text-base shadow active:scale-95"
          >
            +
          </button>
          <span className="px-2 py-1 rounded bg-indigo-950 border border-sky-400/70 text-[11px] font-black text-sky-200">
            {denomCode}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setAnteBet((a) => !a)}
            className="sm:hidden px-2 py-1.5 rounded-lg bg-fuchsia-800 border border-pink-300 text-[10px] font-black"
          >
            ANTE {anteBet ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-black shadow active:scale-95 ${
              autoSpin
                ? 'bg-amber-400 text-stone-950 border-white'
                : 'bg-gradient-to-b from-fuchsia-600 to-purple-900 text-white border-fuchsia-200'
            }`}
          >
            {autoSpin ? 'ရပ်ရန်' : 'အလိုအလျောက်'}
          </button>
          <button
            type="button"
            disabled={isSpinning}
            onClick={runSpin}
            className="px-4 sm:px-6 py-1.5 rounded-xl bg-gradient-to-b from-lime-400 via-green-600 to-emerald-800 border-2 border-lime-200 text-xs sm:text-sm font-black text-white shadow-lg active:scale-95 disabled:opacity-60"
          >
            {isSpinning ? 'လှည့်နေသည်...' : 'လှည့်ရန်'}
          </button>
        </div>
      </footer>

      {showRules && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3">
          <div className="w-full max-w-2xl rounded-2xl bg-[#12061c] border-2 border-amber-400 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-amber-400/30 pb-2">
              <h2 className="text-sm font-black text-amber-300">GAME RULES</h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="px-2.5 py-0.5 rounded bg-red-700 text-xs font-black"
              >
                ✕
              </button>
            </div>

            {rulesPage === 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {(Object.keys(PAYTABLE) as Exclude<SymbolId, 'scatter'>[]).map((sym) => {
                  const [p8, p10, p12] = PAYTABLE[sym];
                  return (
                    <div
                      key={sym}
                      className="rounded-lg bg-white/5 border border-white/15 p-2 flex items-center gap-2"
                    >
                      <div className="w-9 h-9 flex items-center justify-center shrink-0">
                        {renderSymbolArtwork(sym, 'text-2xl')}
                      </div>
                      <div className="leading-tight">
                        <div className="font-bold text-amber-200">{SYMBOL_META[sym].label}</div>
                        <div className="text-[10px] text-slate-200">12–30: {p12}</div>
                        <div className="text-[10px] text-slate-300">10–11: {p10}</div>
                        <div className="text-[10px] text-slate-400">8–9: {p8}</div>
                      </div>
                    </div>
                  );
                })}
                <div className="col-span-2 sm:col-span-3 rounded-lg bg-amber-500/15 border border-amber-300/60 p-2 text-[11px]">
                  <strong>SCATTER (⚡):</strong> 6 = 2000 • 5 = 100 • 4 = 60 (Any position)
                </div>
              </div>
            )}

            {rulesPage === 1 && (
              <div className="space-y-2 text-xs text-slate-100 leading-relaxed">
                <div className="font-black text-amber-300">TUMBLE FEATURE</div>
                <p>အနိုင်ရတဲ့ symbol များ ပျောက်သွားပြီး အပေါ်မှ symbol များ ပြုတ်ကျကာ ဆက်တိုက်တွက်ချက်ပါသည်။</p>
                <div className="font-black text-amber-300">MULTIPLIER ORBS</div>
                <p>2x မှ 1000x အထိ ကျရောက်နိုင်ပြီး tumble အဆုံးတွင် ပေါင်း၍ အနိုင်ရငွေကို မြှောက်ပါသည်။</p>
              </div>
            )}

            {rulesPage === 2 && (
              <div className="space-y-2 text-xs text-slate-100 leading-relaxed">
                <div className="font-black text-amber-300">FREE SPINS RULES</div>
                <p>SCATTER 4 ခုကျလျှင် 15 Free Spins ရရှိပြီး၊ Free Spins အတွင်း Multiplier များ စုပေါင်းတိုးလာပါသည်။ SCATTER 3+ ကျလျှင် +5 spins ထပ်ရပါသည်။</p>
                <div className="font-black text-amber-300">ANTE BET</div>
                <p>Bet ကို 25% တိုးပြီး SCATTER ကျနိုင်ခြေကို မြှင့်တင်နိုင်ပါသည်။</p>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-amber-400/30">
              <button
                type="button"
                onClick={() => setRulesPage((p) => (p + 2) % 3)}
                className="px-4 py-1.5 rounded-lg bg-indigo-700 text-xs font-black"
              >
                ◀ Prev
              </button>
              <span className="text-xs font-bold text-amber-200">Page {rulesPage + 1} / 3</span>
              <button
                type="button"
                onClick={() => setRulesPage((p) => (p + 1) % 3)}
                className="px-4 py-1.5 rounded-lg bg-indigo-700 text-xs font-black"
              >
                Next ▶
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Olympus1000Board;
