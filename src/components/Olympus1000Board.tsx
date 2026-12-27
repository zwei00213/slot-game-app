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
 crown: '/games/demo-cascade/assets/crown.png',
  hourglass: '/games/demo-cascade/assets/hourglass.png',
  ring: '/games/demo-cascade/assets/ring.png',
  cup: '/games/demo-cascade/assets/cup.png',
  red: '/games/demo-cascade/assets/red.png',
  purple: '/games/demo-cascade/assets/purple.png',
 yellow: '/games/demo-cascade/assets/yellow.png',
  green: '/games/demo-cascade/assets/green.png',
 blue: '/games/demo-cascade/assets/blue.png',
  scatter: '/games/demo-cascade/assets/scatter.png',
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
  crown: { label: 'Crown', glyph: '👑', ring: 'border-amber-300', bg: 'bg-amber-400/10' },
  hourglass: { label: 'Hourglass', glyph: '⏳', ring: 'border-emerald-300', bg: 'bg-emerald-400/10' },
  ring: { label: 'Ring', glyph: '💍', ring: 'border-pink-300', bg: 'bg-pink-400/10' },
  cup: { label: 'Chalice', glyph: '🏆', ring: 'border-yellow-300', bg: 'bg-yellow-400/10' },
  red: { label: 'Red Gem', glyph: '♦️', ring: 'border-red-400', bg: 'bg-red-500/10' },
  purple: { label: 'Purple Gem', glyph: '🔻', ring: 'border-fuchsia-400', bg: 'bg-fuchsia-500/10' },
  yellow: { label: 'Yellow Gem', glyph: '⬡', ring: 'border-amber-300', bg: 'bg-amber-300/10' },
  green: { label: 'Green Gem', glyph: '▲', ring: 'border-lime-400', bg: 'bg-lime-400/10' },
  blue: { label: 'Blue Gem', glyph: '🔷', ring: 'border-sky-300', bg: 'bg-sky-400/10' },
  scatter: { label: 'Scatter', glyph: '⚡', ring: 'border-yellow-200', bg: 'bg-yellow-300/15' },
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
  const scatterChance = anteActive ? 0.095 : 0.055;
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
  const [animPhase, setAnimPhase] = useState<'idle' | 'drop-out' | 'drop-in' | 'tumble'>('idle');
  const [animKey, setAnimKey] = useState<number>(0);
  const [lastWin, setLastWin] = useState<number>(0);
  const [tumbleStep, setTumbleStep] = useState<number>(0);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState<number>(0);
  const [totalFreeMultiplier, setTotalFreeMultiplier] = useState<number>(0);
  const [showRules, setShowRules] = useState<boolean>(false);
  const [rulesPage, setRulesPage] = useState<number>(0);
  const [bannerText, setBannerText] = useState<string>('SPIN TO WIN!');

  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const effectiveBet = useMemo(
    () => (anteBet ? Math.round(betMultiplier * 1.25) : betMultiplier),
    [anteBet, betMultiplier]
  );

  const buyFreeSpinsCost = useMemo(() => betMultiplier * 100, [betMultiplier]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, []);

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const renderSymbolArtwork = (sym: SymbolId, sizeClass = 'text-2xl sm:text-3xl') => {
    const url = SYMBOL_IMAGE_URLS[sym];
    if (url) {
      return (
        <img
          src={url}
          alt={SYMBOL_META[sym].label}
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.55)]"
        />
      );
    }
    return (
      <span className={`${sizeClass} leading-none drop-shadow-[0_3px_6px_rgba(0,0,0,0.65)]`}>
        {SYMBOL_META[sym].glyph}
      </span>
    );
  };

  const handleBuyFreeSpins = useCallback(() => {
    if (isSpinning || freeSpinsLeft > 0) return;
    if (coins < buyFreeSpinsCost) {
      setBannerText('လက်ကျန်ငွေ မလုံလောက်ပါ — BUY FREE SPINS');
      return;
    }
    onCoinsChange((c) => Math.max(0, c - buyFreeSpinsCost));
    setFreeSpinsLeft(15);
    setTotalFreeMultiplier(0);
    setBannerText('15 FREE SPINS BOUGHT! PRESS SPIN');
  }, [isSpinning, freeSpinsLeft, coins, buyFreeSpinsCost, onCoinsChange]);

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
    setBannerText(inFreeSpins ? 'FREE SPINS!' : 'GOOD LUCK!');

    setAnimPhase('drop-out');
    setAnimKey((k) => k + 1);
    await sleep(340);
    if (!isMountedRef.current) return;

    let currentGrid = Array.from({ length: TOTAL_CELLS }, () => randomSymbol(anteBet));
    let currentMults = rollMultiplierMap(currentGrid, inFreeSpins);
    setGrid(currentGrid);
    setMultipliers(currentMults);
    setAnimPhase('drop-in');
    setAnimKey((k) => k + 1);
    await sleep(540);
    if (!isMountedRef.current) return;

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

      if (step === 1 && scatterIdxs.length >= 4 && !inFreeSpins) {
        setFreeSpinsLeft(15);
        setTotalFreeMultiplier(0);
        setBannerText('4+ SCATTER! 15 FREE SPINS AWARDED');
      } else if (inFreeSpins && scatterIdxs.length >= 3 && step === 1) {
        scatterRetrigger += 5;
        setBannerText('3+ SCATTER! +5 FREE SPINS');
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
      await sleep(500);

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
      setAnimPhase('tumble');
      setAnimKey((k) => k + 1);
      setGrid(currentGrid);
      setMultipliers(currentMults);
      await sleep(360);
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
      setBannerText(`WIN: ${finalWin.toLocaleString()}`);
    } else {
      setBannerText('SPIN TO WIN!');
    }

    if (scatterRetrigger > 0) {
      setFreeSpinsLeft((f) => f + scatterRetrigger);
    }

    setAnimPhase('idle');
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
      className="h-[100dvh] w-full flex flex-col justify-between select-none text-white overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 12%, #f59e0b33 0%, #6d28d9 35%, #3b0764 70%, #24063a 100%)',
      }}
    >
      <style>{`
        @keyframes olympusDropOut {
          0% { transform: translateY(0%); opacity: 1; }
          100% { transform: translateY(130%); opacity: 0.15; }
        }
        @keyframes olympusDropIn {
          0% { transform: translateY(-135%); opacity: 0.25; }
          74% { transform: translateY(6%); opacity: 1; }
          88% { transform: translateY(-2.5%); opacity: 1; }
          100% { transform: translateY(0%); opacity: 1; }
        }
        @keyframes olympusTumbleDrop {
          0% { transform: translateY(-75%); opacity: 0.4; }
          78% { transform: translateY(4%); opacity: 1; }
          100% { transform: translateY(0%); opacity: 1; }
        }
        .olympus-drop-out {
          animation: olympusDropOut 0.26s cubic-bezier(0.55, 0, 1, 0.45) both;
        }
        .olympus-drop-in {
          animation: olympusDropIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .olympus-tumble-drop {
          animation: olympusTumbleDrop 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      <header className="h-[46px] px-2 sm:px-4 flex items-center justify-between bg-gradient-to-b from-[#4c1d95] to-[#2e0547] border-b-2 border-amber-400/90 shrink-0">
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
            className="px-2.5 py-1 rounded bg-purple-950/75 border border-amber-400/60 text-[11px] font-bold text-amber-200"
          >
            {roomName}
          </button>
        </div>

        <div className="text-[11px] sm:text-xs font-black tracking-wider text-amber-300 drop-shadow">
          WIN UP TO 15000 X BET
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
        <div className="hidden sm:flex flex-col items-center gap-2.5 w-[108px] shrink-0">
          <button
            type="button"
            disabled={isSpinning || freeSpinsLeft > 0}
            onClick={handleBuyFreeSpins}
            className="w-full rounded-xl p-2 bg-gradient-to-b from-sky-400 via-blue-600 to-indigo-900 border-2 border-amber-300 text-center shadow-lg active:scale-95 disabled:opacity-60 transition"
          >
            <div className="text-[10px] font-black text-amber-200 leading-tight">
              BUY<br />FREE SPINS
            </div>
            <div className="text-sm font-black text-white mt-0.5 tabular-nums">
              ${buyFreeSpinsCost.toLocaleString()}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setAnteBet((a) => !a)}
            className={`w-full rounded-xl p-2 border-2 text-center shadow-lg active:scale-95 transition ${
              anteBet
                ? 'bg-gradient-to-b from-lime-400 via-emerald-600 to-emerald-950 border-lime-200'
                : 'bg-gradient-to-b from-amber-400 via-amber-600 to-amber-950 border-amber-200'
            }`}
          >
            <div className="text-[9px] font-black text-stone-950 leading-tight">BET</div>
            <div className="text-xs font-black text-white tabular-nums">${effectiveBet}</div>
            <div className="text-[8px] font-extrabold text-amber-100 leading-tight mt-0.5">
              DOUBLE CHANCE<br />TO WIN FEATURE
            </div>
            <div
              className={`mt-1 mx-auto w-12 py-0.5 rounded-full text-[9px] font-black border ${
                anteBet
                  ? 'bg-emerald-950 text-lime-300 border-lime-300'
                  : 'bg-stone-950 text-red-300 border-red-300'
              }`}
            >
              {anteBet ? 'ON' : 'OFF'}
            </div>
          </button>

          {freeSpinsLeft > 0 && (
            <div className="w-full rounded-xl p-2 bg-purple-950/85 border-2 border-amber-300 text-center">
              <div className="text-[9px] text-amber-300 font-bold">FREE SPINS</div>
              <div className="text-base font-black text-emerald-300">{freeSpinsLeft}</div>
              <div className="text-[9px] text-purple-200">MULT {totalFreeMultiplier}x</div>
            </div>
          )}
        </div>

        <div className="w-full max-w-[780px] max-h-full aspect-[6/5] flex flex-col">
          <div className="flex-1 min-h-0 rounded-xl border-[4px] border-amber-400 bg-gradient-to-b from-[#581c87]/85 via-[#3b0764]/85 to-[#2e0547]/90 p-1.5 sm:p-2 shadow-[0_0_32px_rgba(251,191,36,0.38)] grid grid-cols-6 gap-1 overflow-hidden">
            {Array.from({ length: COLS }, (_, col) => {
              const animClass =
                animPhase === 'drop-out'
                  ? 'olympus-drop-out'
                  : animPhase === 'drop-in'
                    ? 'olympus-drop-in'
                    : animPhase === 'tumble'
                      ? 'olympus-tumble-drop'
                      : '';

              const delayMs =
                animPhase === 'drop-out'
                  ? col * 32
                  : animPhase === 'drop-in'
                    ? col * 58
                    : animPhase === 'tumble'
                      ? col * 38
                      : 0;

              return (
                <div
                  key={`${col}-${animKey}-${animPhase}`}
                  style={{ animationDelay: `${delayMs}ms` }}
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
                        className={`relative rounded-md ${meta.bg} border ${
                          isWin
                            ? 'border-yellow-200 ring-2 ring-amber-300 scale-[1.04] z-10'
                            : `${meta.ring}/40`
                        } flex items-center justify-center transition-transform`}
                      >
                        {renderSymbolArtwork(sym)}
                        {mult && (
                          <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-purple-950/90 border border-amber-300 text-[9px] sm:text-[10px] font-black text-amber-300 leading-tight">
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

        <div className="hidden md:flex flex-col items-center justify-center w-[116px] shrink-0 text-center">
          <div className="px-2 py-1.5 rounded-xl bg-purple-950/70 border-2 border-amber-400 shadow-lg">
            <div className="text-[10px] font-black text-amber-200">GATES OF</div>
            <div className="text-sm font-black text-amber-400 leading-none">OLYMPUS</div>
            <div className="text-2xl font-black text-yellow-300 leading-tight drop-shadow">
              1000
            </div>
          </div>
          <div className="mt-3 text-6xl drop-shadow-[0_6px_14px_rgba(250,204,21,0.5)]">⚡</div>
        </div>
      </main>

      <footer className="h-[64px] px-2 sm:px-5 flex items-center justify-between gap-2 bg-gradient-to-t from-[#24063a] via-[#4c1d95] to-[#3b0764] border-t-2 border-amber-400/90 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              setRulesPage(0);
              setShowRules(true);
            }}
            className="w-9 h-9 rounded-full bg-purple-950/80 border-2 border-amber-300 font-black text-sm text-amber-200 shadow active:scale-95"
          >
            i
          </button>

          <div className="flex flex-col leading-tight">
            <div className="text-[10px] sm:text-xs font-black text-amber-300 tabular-nums">
              CREDIT <span className="text-white">${coins.toLocaleString()}</span>
            </div>
            <div className="text-[10px] sm:text-xs font-black text-amber-300 tabular-nums">
              BET <span className="text-white">${effectiveBet.toLocaleString()}</span>{' '}
              <span className="text-[9px] text-sky-300">({denomCode})</span>
            </div>
          </div>
        </div>

        <div className="hidden sm:flex flex-col items-center justify-center text-center">
          <div className="text-sm font-black tracking-wide text-amber-200 drop-shadow">
            {bannerText}
          </div>
          {lastWin > 0 && (
            <div className="text-[10px] font-bold text-emerald-300">
              WIN ${lastWin.toLocaleString()} {tumbleStep > 0 ? `• TUMBLE ${tumbleStep}` : ''}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setBetMultiplier((b) => Math.max(10, b - 10))}
            className="w-8 h-8 rounded-full bg-purple-950/80 border-2 border-white/80 font-black text-base text-white shadow active:scale-95 disabled:opacity-50"
          >
            -
          </button>

          <div className="flex flex-col items-center">
            <button
              type="button"
              disabled={isSpinning}
              onClick={runSpin}
              className="w-[46px] h-[46px] rounded-full bg-gradient-to-b from-stone-100 via-amber-200 to-amber-500 border-[3px] border-white text-stone-950 font-black text-lg flex items-center justify-center shadow-[0_0_14px_rgba(255,255,255,0.45)] active:scale-95 disabled:opacity-60 transition"
              title="Spin"
            >
              ⟳
            </button>
            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              className={`mt-[-6px] px-2 py-[1px] rounded-full text-[8px] font-black border shadow ${
                autoSpin
                  ? 'bg-amber-400 text-stone-950 border-white'
                  : 'bg-purple-950/90 text-amber-200 border-amber-300'
              }`}
            >
              {autoSpin ? 'STOP' : 'AUTOPLAY'}
            </button>
          </div>

          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setBetMultiplier((b) => Math.min(1000, b + 10))}
            className="w-8 h-8 rounded-full bg-purple-950/80 border-2 border-white/80 font-black text-base text-white shadow active:scale-95 disabled:opacity-50"
          >
            +
          </button>
        </div>
      </footer>

      {showRules && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
          <div className="w-full max-w-2xl rounded-2xl bg-[#24063a] border-2 border-amber-400 p-4 flex flex-col gap-3">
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
                      className="rounded-lg bg-white/10 border border-white/15 p-2 flex items-center gap-2"
                    >
                      <div className="w-9 h-9 flex items-center justify-center shrink-0">
                        {renderSymbolArtwork(sym, 'text-2xl')}
                      </div>
                      <div className="leading-tight">
                        <div className="font-bold text-amber-200">{SYMBOL_META[sym].label}</div>
                        <div className="text-[10px] text-slate-100">12–30: {p12}</div>
                        <div className="text-[10px] text-slate-200">10–11: {p10}</div>
                        <div className="text-[10px] text-slate-300">8–9: {p8}</div>
                      </div>
                    </div>
                  );
                })}
                <div className="col-span-2 sm:col-span-3 rounded-lg bg-amber-500/20 border border-amber-300/60 p-2 text-[11px]">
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
                <div className="font-black text-amber-300">FREE SPINS & BUY FEATURE</div>
                <p>SCATTER 4 ခုကျလျှင် 15 Free Spins ရရှိပြီး၊ BUY FREE SPINS ဖြင့်လည်း 100x Bet ပေး၍ ချက်ချင်း ဝယ်ယူနိုင်ပါသည်။</p>
                <div className="font-black text-amber-300">DOUBLE CHANCE (ANTE BET)</div>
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