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

const BG_IMAGE_URL = '/games/demo-cascade/assets/olympus-bg.jpeg';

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
  2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 50, 100, 250, 500,
];

const SYMBOL_META: Record<SymbolId, { label: string; glyph: string }> = {
  crown: { label: 'Crown', glyph: '👑' },
  hourglass: { label: 'Hourglass', glyph: '⏳' },
  ring: { label: 'Ring', glyph: '💍' },
  cup: { label: 'Chalice', glyph: '🏆' },
  red: { label: 'Red Gem', glyph: '♦️' },
  purple: { label: 'Purple Gem', glyph: '🔻' },
  yellow: { label: 'Yellow Gem', glyph: '🔶' },
  green: { label: 'Green Gem', glyph: '🔺' },
  blue: { label: 'Blue Gem', glyph: '🔷' },
  scatter: { label: 'Scatter', glyph: '⚡' },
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
  const [bannerText, setBannerText] = useState<string>('လှည့်ရန် အသင့်ရှိပါပြီ');
  const [hasBgImg, setHasBgImg] = useState<boolean>(true);
  const [brokenSymbols, setBrokenSymbols] = useState<Set<SymbolId>>(new Set());

  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const effectiveBet = useMemo(
    () => (anteBet ? Math.round(betMultiplier * 1.25) : betMultiplier),
    [anteBet, betMultiplier]
  );

  const activeMultBadge = useMemo(() => {
    const vals = Object.values(multipliers);
    return vals.length > 0 ? Math.max(...vals) : null;
  }, [multipliers]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, []);

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const renderSymbolArtwork = (
    sym: SymbolId,
    isWin = false,
    sizeClass = 'text-5xl md:text-6xl'
  ) => {
    const url = SYMBOL_IMAGE_URLS[sym];
    if (url && !brokenSymbols.has(sym)) {
      return (
        <img
          src={url}
          alt={SYMBOL_META[sym].label}
          draggable={false}
          onError={() =>
            setBrokenSymbols((prev) => {
              const next = new Set(prev);
              next.add(sym);
              return next;
            })
          }
          className={`w-full h-full object-contain pointer-events-none select-none transition-transform duration-150 drop-shadow-[0_6px_12px_rgba(0,0,0,0.82)] ${
            isWin ? 'scale-[1.30]' : 'scale-[1.18]'
          }`}
        />
      );
    }
    return (
      <span className={`${sizeClass} leading-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.82)]`}>
        {SYMBOL_META[sym].glyph}
      </span>
    );
  };

  const runSpin = useCallback(async () => {
    if (isSpinning) return;

    const inFreeSpins = freeSpinsLeft > 0;
    const cost = inFreeSpins ? 0 : effectiveBet;

    if (!inFreeSpins) {
      if (coins < cost) {
        setBannerText('လက်ကျန်ငွေ မလုံလောက်ပါ');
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
    setBannerText(inFreeSpins ? 'အခမဲ့လှည့်ခြင်း!' : 'ကံကောင်းပါစေ!');

    setAnimPhase('drop-out');
    setAnimKey((k) => k + 1);
    await sleep(340);
    if (!isMountedRef.current) return;

    const currentGrid = Array.from({ length: TOTAL_CELLS }, () => randomSymbol(anteBet));
    let workingGrid = currentGrid;
    let currentMults = rollMultiplierMap(workingGrid, inFreeSpins);
    setGrid(workingGrid);
    setMultipliers(currentMults);
    setAnimPhase('drop-in');
    setAnimKey((k) => k + 1);
    await sleep(540);
    if (!isMountedRef.current) return;

    let sequenceBaseWin = 0;
    let screenMultSum = 0;
    let step = 0;
    let scatterRetrigger = 0;
    let triggeredFreeSpins = false;

    while (isMountedRef.current) {
      step += 1;
      setTumbleStep(step);

      const counts: Partial<Record<SymbolId, number[]>> = {};
      workingGrid.forEach((sym, idx) => {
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
        triggeredFreeSpins = true;
        setFreeSpinsLeft(15);
        setTotalFreeMultiplier(0);
        setBannerText('4+ SCATTER! 15 FREE SPINS');
      } else if (inFreeSpins && scatterIdxs.length >= 3 && step === 1) {
        scatterRetrigger += 5;
        setBannerText('3+ SCATTER! +5 FREE SPINS');
      }

      if (winSet.size === 0) break;

      sequenceBaseWin += stepWin;

      // Screen ပေါ်ရှိ MULTIPLIER orb အားလုံးကို ပေါင်းထည့်ခြင်း (Tumble sequence အဆုံးတွင် မြှောက်ရန်)
      const stepScreenMults = Object.values(currentMults).reduce((acc, v) => acc + v, 0);
      screenMultSum += stepScreenMults;

      setWinningIndices(winSet);
      setBannerText(`TUMBLE #${step} WIN: ${Math.round(stepWin)}`);
      await sleep(500);

      const nextGrid = [...workingGrid];
      for (let col = 0; col < COLS; col++) {
        const colSurvivors: SymbolId[] = [];
        for (let row = ROWS - 1; row >= 0; row--) {
          const idx = row * COLS + col;
          if (!winSet.has(idx)) {
            colSurvivors.push(workingGrid[idx]);
          }
        }
        const needed = ROWS - colSurvivors.length;
        const fresh = Array.from({ length: needed }, () => randomSymbol(anteBet));
        const combinedTopToBottom = [...fresh.reverse(), ...colSurvivors.reverse()];
        for (let row = 0; row < ROWS; row++) {
          nextGrid[row * COLS + col] = combinedTopToBottom[row];
        }
      }

      workingGrid = nextGrid;
      currentMults = rollMultiplierMap(workingGrid, inFreeSpins);
      setWinningIndices(new Set());
      setAnimPhase('tumble');
      setAnimKey((k) => k + 1);
      setGrid(workingGrid);
      setMultipliers(currentMults);
      await sleep(360);
    }

    let finalWin = Math.round(sequenceBaseWin);
    if (sequenceBaseWin > 0) {
      if (inFreeSpins || triggeredFreeSpins) {
        const nextTotalMult = totalFreeMultiplier + screenMultSum;
        setTotalFreeMultiplier(nextTotalMult);
        const factor = Math.max(1, nextTotalMult);
        finalWin = Math.round(sequenceBaseWin * factor);
      } else if (screenMultSum > 0) {
        finalWin = Math.round(sequenceBaseWin * screenMultSum);
      }
      onCoinsChange((c) => c + finalWin);
      setLastWin(finalWin);
      setBannerText(`အနိုင်ရရှိသည်: ${finalWin.toLocaleString()}`);
    } else {
      setBannerText('လှည့်ရန် အသင့်ရှိပါပြီ');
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
      className="relative h-[100dvh] max-h-[100dvh] w-full flex flex-col justify-between select-none text-white overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 25%, #fff3b0 0%, #7dd3fc 34%, #3b0764 78%, #19032e 100%)',
      }}
    >
      {hasBgImg ? (
        <img
          src={BG_IMAGE_URL}
          alt=""
          aria-hidden="true"
          onError={() => setHasBgImg(false)}
          className="pointer-events-none absolute inset-0 w-full h-full object-cover z-0"
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 700"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 w-full h-full z-0"
        >
          <rect width="1200" height="700" fill="#2563eb" />
        </svg>
      )}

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

      {/* Compact Top HUD */}
      <header className="relative z-20 h-[26px] sm:h-[30px] px-2 flex items-center justify-between gap-1.5 bg-gradient-to-b from-[#4a0e78] via-[#2c054a] to-[#1a022e] border-b border-amber-400 shrink-0">
        <button
          type="button"
          onClick={onBackToLobby}
          className="w-6 h-5 sm:w-7 sm:h-6 rounded bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 border border-amber-100 text-stone-950 font-black text-xs shadow active:scale-95 shrink-0 flex items-center justify-center leading-none"
          title="Lobby"
        >
          🏠
        </button>

        <div className="flex-1 max-w-[920px] h-5 sm:h-6 rounded-full bg-gradient-to-r from-[#520b88] via-[#7f169e] to-[#520b88] border border-amber-400 px-3 sm:px-5 flex items-center justify-between font-black shadow-inner">
          <div className="flex items-center gap-1 leading-none">
            <span className="text-amber-200 text-[9px] sm:text-[11px]">လက်ကျန်ငွေ</span>
            <span className="text-amber-300 text-[10px] sm:text-xs tabular-nums">
              {coins.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-1 leading-none">
            <span className="text-amber-200 text-[9px] sm:text-[11px]">ကြေး</span>
            <span className="text-amber-300 text-[10px] sm:text-xs tabular-nums">
              {effectiveBet}
            </span>
          </div>
          <div className="flex items-center gap-1 leading-none">
            <span className="text-amber-200 text-[9px] sm:text-[11px]">အနိုင်ရရှိသည်</span>
            <span className="text-amber-300 text-[10px] sm:text-xs tabular-nums">
              {lastWin.toLocaleString()}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setRulesPage(0);
            setShowRules(true);
          }}
          className="w-6 h-5 sm:w-7 sm:h-6 rounded-full bg-gradient-to-b from-sky-300 to-sky-700 border border-white text-white font-black text-xs shadow active:scale-95 shrink-0 flex items-center justify-center leading-none"
          title="Settings / Rules"
        >
          ⚙
        </button>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 flex-1 min-h-0 px-1.5 py-0.5 flex items-stretch justify-between gap-1.5 overflow-hidden">
        {/* Left column */}
        <div className="flex flex-col justify-between items-center h-full w-[108px] sm:w-[132px] shrink-0 py-0.5">
          <button
            type="button"
            onClick={onBackToRooms}
            className="w-9 h-7 rounded-r-lg bg-gradient-to-b from-amber-300 to-amber-700 border border-amber-100 text-stone-950 font-black text-xs shadow self-start flex items-center justify-center"
            title={roomName}
          >
            ▶
          </button>

          <button
            type="button"
            onClick={() => setAnteBet((a) => !a)}
            title="Toggle Ante Bet (Double Chance)"
            className="w-[104px] sm:w-[128px] h-[104px] sm:h-[128px] rounded-xl bg-[#240a16]/95 border-[3px] border-amber-400 shadow-[0_0_22px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center p-2 active:scale-95 transition"
          >
            {activeMultBadge ? (
              <span className="text-3xl font-black text-amber-300 tabular-nums">
                {activeMultBadge}x
              </span>
            ) : (
              <span className="text-sm font-black text-amber-200/90">
                {anteBet ? 'ANTE ON' : 'MULT'}
              </span>
            )}
            {freeSpinsLeft > 0 && (
              <span className="mt-1 text-xs font-black text-emerald-300">
                FS {freeSpinsLeft}
              </span>
            )}
            {totalFreeMultiplier > 0 && (
              <span className="mt-0.5 text-[10px] font-black text-amber-300">
                TOTAL {totalFreeMultiplier}x
              </span>
            )}
          </button>
        </div>

        {/* Center Board */}
        <div className="flex-1 min-w-0 h-full flex items-center justify-center">
          <div className="w-full h-full max-w-[1080px] rounded-xl border-[3px] border-amber-300 bg-gradient-to-b from-[#5b177a]/95 via-[#430d61]/95 to-[#2b0642]/95 p-1 shadow-[0_10px_30px_rgba(0,0,0,0.65)] flex flex-col min-h-0">
            <div className="flex-1 min-h-0 grid grid-cols-6 divide-x-2 divide-amber-300/60 overflow-hidden rounded-lg border-2 border-amber-300/80">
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
                    className={`grid grid-rows-5 h-full min-h-0 ${animClass}`}
                  >
                    {Array.from({ length: ROWS }, (_, row) => {
                      const idx = row * COLS + col;
                      const sym = grid[idx];
                      const mult = multipliers[idx];
                      const isWin = winningIndices.has(idx);

                      return (
                        <div
                          key={idx}
                          className={`relative min-h-0 min-w-0 h-full flex items-center justify-center px-0.5 py-0.5 overflow-hidden ${
                            isWin ? 'bg-amber-300/25 ring-2 ring-inset ring-amber-200 z-10' : ''
                          }`}
                        >
                          {renderSymbolArtwork(sym, isWin)}
                          {mult && (
                            <span className="absolute bottom-0.5 right-0.5 px-1 py-0.5 rounded bg-purple-950/95 border border-amber-300 text-[10px] font-black text-amber-300 leading-none z-20">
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
        </div>

        {/* Right column intentionally empty so baked-in Zeus in olympus-bg.jpeg shows cleanly */}
        <div className="w-[136px] sm:w-[216px] shrink-0 pointer-events-none" aria-hidden="true" />
      </main>

      {/* Bottom Control Bar */}
      <footer className="relative z-20 h-[44px] sm:h-[50px] w-full px-1.5 sm:px-3 pt-1 pb-[calc(4px+env(safe-area-inset-bottom))] flex items-center justify-between gap-1 sm:gap-1.5 bg-gradient-to-t from-[#3a055e] via-[#5e0f96] to-[#3c0661] border-t border-amber-400 shrink-0 overflow-hidden">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setRulesPage(0);
              setShowRules(true);
            }}
            className="w-7 h-8 sm:w-9 sm:h-9 rounded bg-gradient-to-b from-sky-300 to-blue-700 border border-white font-black text-xs sm:text-sm text-white shadow active:scale-95 flex items-center justify-center shrink-0"
            title="Info / Rules"
          >
            i
          </button>

          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setBetMultiplier((b) => Math.max(10, b - 10))}
            className="w-7 h-8 sm:w-9 sm:h-9 rounded bg-gradient-to-b from-sky-300 to-blue-700 border border-white font-black text-sm sm:text-base text-white shadow active:scale-95 disabled:opacity-50 flex items-center justify-center shrink-0"
            title="Decrease Bet"
          >
            -
          </button>

          <div className="min-w-[34px] sm:min-w-[48px] px-1.5 h-8 sm:h-9 rounded bg-[#1d0530] border border-amber-400 flex items-center justify-center text-[11px] sm:text-xs font-black text-amber-200 tabular-nums whitespace-nowrap shrink-0">
            {effectiveBet}
          </div>

          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setBetMultiplier((b) => Math.min(1000, b + 10))}
            className="w-7 h-8 sm:w-9 sm:h-9 rounded bg-gradient-to-b from-sky-300 to-blue-700 border border-white font-black text-sm sm:text-base text-white shadow active:scale-95 disabled:opacity-50 flex items-center justify-center shrink-0"
            title="Increase Bet"
          >
            +
          </button>

          <div className="w-7 h-8 sm:w-9 sm:h-9 rounded bg-gradient-to-b from-sky-300 to-blue-700 border border-white flex items-center justify-center text-[9px] sm:text-[11px] font-black text-white shrink-0">
            {denomCode || '1C'}
          </div>
        </div>

        <div className="flex-1 min-w-0 h-8 sm:h-9 rounded bg-[#47056b] border border-pink-400/80 flex items-center justify-center px-2 text-[10px] sm:text-xs font-black text-amber-200 whitespace-nowrap overflow-hidden text-ellipsis">
          {bannerText}
          {tumbleStep > 0 && isSpinning ? ` (#${tumbleStep})` : ''}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setAnteBet((a) => !a)}
            className="h-8 sm:h-9 px-1.5 sm:px-2.5 rounded bg-gradient-to-b from-indigo-500 to-indigo-900 border border-sky-300 flex items-center justify-center text-[9px] sm:text-xs font-black text-white shadow active:scale-95 whitespace-nowrap shrink-0"
          >
            လိုက်ခွဲပြောင်းပါ
          </button>

          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            className={`h-8 sm:h-9 px-1.5 sm:px-2.5 rounded border text-[9px] sm:text-xs font-black shadow active:scale-95 whitespace-nowrap shrink-0 ${
              autoSpin
                ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950 border-white'
                : 'bg-gradient-to-b from-indigo-500 to-indigo-900 text-white border-sky-300'
            }`}
          >
            {autoSpin ? 'ရပ်တန့်မည်' : 'အလိုအလျောက်'}
          </button>

          <button
            type="button"
            disabled={isSpinning}
            onClick={runSpin}
            className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded bg-gradient-to-b from-lime-400 via-green-600 to-emerald-800 border border-lime-200 flex items-center justify-center shadow-[0_0_12px_rgba(74,222,128,0.45)] active:scale-95 disabled:opacity-60 transition whitespace-nowrap shrink-0"
          >
            <span className="text-[11px] sm:text-sm font-black text-white drop-shadow leading-none">
              လှည့်ရန်
            </span>
          </button>
        </div>
      </footer>

      {showRules && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3">
          <div className="w-full max-w-3xl rounded-2xl bg-black/95 border-2 border-amber-400 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-amber-400/30 pb-2">
              <h2 className="text-base font-black text-amber-300">GAME RULES</h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="px-3 py-1 rounded bg-red-700 text-xs font-black"
              >
                ✕
              </button>
            </div>

            {rulesPage === 0 && (
              <div className="space-y-3 text-xs text-slate-100">
                <p className="text-center text-amber-100">
                  Symbols pay anywhere on the screen. The total number of the same symbol on the
                  screen at the end of a spin determines the value of the win.
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {(Object.keys(PAYTABLE) as Exclude<SymbolId, 'scatter'>[]).map((sym) => {
                    const [p8, p10, p12] = PAYTABLE[sym];
                    return (
                      <div
                        key={sym}
                        className="rounded-lg bg-white/10 border border-white/15 p-2 flex flex-col items-center text-center"
                      >
                        <div className="w-10 h-10 flex items-center justify-center">
                          {renderSymbolArtwork(sym, false, 'text-2xl')}
                        </div>
                        <div className="text-[10px] font-bold text-amber-200 mt-1">
                          12–30: {p12}
                        </div>
                        <div className="text-[10px] text-slate-200">10–11: {p10}</div>
                        <div className="text-[10px] text-slate-300">8–9: {p8}</div>
                      </div>
                    );
                  })}
                </div>
                <div className="rounded-lg bg-amber-500/20 border border-amber-300/60 p-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong>SCATTER:</strong> 6 = 2000 · 5 = 100 · 4 = 60
                  </div>
                  <div className="text-amber-100">
                    Present on all reels · Pays on any position
                  </div>
                </div>
              </div>
            )}

            {rulesPage === 1 && (
              <div className="space-y-3 text-xs sm:text-sm text-slate-100 leading-relaxed text-center">
                <div className="font-black text-amber-300 text-sm">FREE SPINS RULES</div>
                <p>
                  The FREE SPINS FEATURE is awarded when 4 or more SCATTER symbols hit anywhere on
                  the screen. The round starts with 15 free spins.
                </p>
                <p>
                  During the FREE SPINS round, whenever a MULTIPLIER symbol hits and the spin
                  results in a win, the MULTIPLIER value gets added to the total multiplier. For the
                  whole duration of the round, whenever any new MULTIPLIER symbol hits and results
                  in a win, the total multiplier value is also used to multiply the win.
                </p>
                <p>
                  Whenever 3 or more SCATTER symbols hit during the FREE SPINS ROUND, 5 additional
                  free spins are awarded. Special reels are in play during the FREE SPINS ROUND.
                </p>
                <div className="font-black text-amber-300 text-sm pt-1">ANTE BET</div>
                <p>
                  The player has the option to increase the bet multiplier by 25%, to 25x bet per
                  line. When playing with ante bet active, the chance to hit SCATTER symbols
                  increases.
                </p>
              </div>
            )}

            {rulesPage === 2 && (
              <div className="space-y-3 text-xs sm:text-sm text-slate-100 leading-relaxed text-center">
                <div className="font-black text-amber-300 text-sm">TUMBLE FEATURE</div>
                <p>
                  The TUMBLE FEATURE means that after every spin, winning combinations are paid and
                  all winning symbols disappear. The remaining symbols fall to the bottom of the
                  screen and the empty positions are replaced with symbols coming from above.
                </p>
                <p>
                  Tumbling will continue until no more winning combinations appear as a result of a
                  tumble. There&apos;s no limit to the number of possible tumbles.
                </p>
                <p>
                  All wins are added to the player&apos;s balance after all of the tumbles resulted
                  from a base spin have been played.
                </p>
                <div className="rounded-lg bg-amber-500/15 border border-amber-300/50 p-2.5 text-xs text-amber-100">
                  Multiplier symbols (2x, 3x, 4x, 5x, 6x, 8x, 10x, 12x, 15x, 20x, 25x, 50x, 100x,
                  250x, 500x) are added together when the tumbling sequence ends and multiply the
                  total win of the sequence.
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-amber-400/30">
              <button
                type="button"
                onClick={() => setRulesPage((p) => (p + 2) % 3)}
                className="px-4 py-1.5 rounded-lg bg-indigo-700 text-xs font-black"
              >
                ← Prev
              </button>
              <span className="text-xs font-bold text-amber-200">Page {rulesPage + 1} / 3</span>
              <button
                type="button"
                onClick={() => setRulesPage((p) => (p + 1) % 3)}
                className="px-4 py-1.5 rounded-lg bg-indigo-700 text-xs font-black"
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Olympus1000Board;