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

const BG_IMAGE_URL = '/games/demo-cascade/assets/olympus-bg.png';
const LOGO_IMAGE_URL = '/games/demo-cascade/assets/olympus-logo.png';
const ZEUS_IMAGE_URL = '/games/demo-cascade/assets/zeus-right.png';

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
  const [hasBgImg, setHasBgImg] = useState<boolean>(true);
  const [hasLogoImg, setHasLogoImg] = useState<boolean>(true);
  const [hasZeusImg, setHasZeusImg] = useState<boolean>(true);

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

  const renderSymbolArtwork = (sym: SymbolId, sizeClass = 'text-2xl sm:text-3xl') => {
    const url = SYMBOL_IMAGE_URLS[sym];
    if (url) {
      return (
        <img
          src={url}
          alt={SYMBOL_META[sym].label}
          draggable={false}
          className="max-w-full max-h-full w-auto h-auto object-contain pointer-events-none select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.55)]"
        />
      );
    }
    return (
      <span className={`${sizeClass} leading-none drop-shadow-[0_3px_6px_rgba(0,0,0,0.65)]`}>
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
      className="relative h-[100dvh] w-full flex flex-col justify-between select-none text-white overflow-hidden"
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
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="52%" stopColor="#93c5fd" />
              <stop offset="84%" stopColor="#fde68a" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="pillarGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="55%" stopColor="#e5e7eb" />
              <stop offset="100%" stopColor="#9ca3af" />
            </linearGradient>
          </defs>
          <rect width="1200" height="700" fill="url(#skyGrad)" />
          <circle cx="600" cy="240" r="240" fill="#fef08a" opacity="0.28" />
          {/* Left pillars */}
          <rect x="28" y="95" width="76" height="535" rx="6" fill="url(#pillarGrad)" opacity="0.92" />
          <rect x="16" y="75" width="100" height="28" rx="4" fill="#fbbf24" />
          <rect x="148" y="165" width="54" height="445" rx="5" fill="url(#pillarGrad)" opacity="0.72" />
          {/* Right pillars */}
          <rect x="1096" y="95" width="76" height="535" rx="6" fill="url(#pillarGrad)" opacity="0.92" />
          <rect x="1084" y="75" width="100" height="28" rx="4" fill="#fbbf24" />
          <rect x="998" y="165" width="54" height="445" rx="5" fill="url(#pillarGrad)" opacity="0.72" />
          {/* Flame accents */}
          <ellipse cx="66" cy="64" rx="22" ry="34" fill="#f97316" opacity="0.88" />
          <ellipse cx="66" cy="68" rx="11" ry="18" fill="#fef08a" />
          <ellipse cx="1134" cy="64" rx="22" ry="34" fill="#f97316" opacity="0.88" />
          <ellipse cx="1134" cy="68" rx="11" ry="18" fill="#fef08a" />
          {/* Golden ground */}
          <rect x="0" y="612" width="1200" height="88" fill="#92400e" opacity="0.85" />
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

      {/* Top HUD */}
      <header className="relative z-20 h-[54px] px-2 sm:px-4 flex items-center justify-between gap-2 bg-gradient-to-b from-[#4a0e78] via-[#2c054a] to-[#1a022e] border-b-2 border-amber-400 shrink-0">
        <button
          type="button"
          onClick={onBackToLobby}
          className="w-10 h-9 rounded-lg bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 border border-amber-100 text-stone-950 font-black text-base shadow active:scale-95 shrink-0"
          title="Lobby"
        >
          🏠
        </button>

        <div className="flex-1 max-w-[780px] h-10 rounded-full bg-gradient-to-r from-[#520b88] via-[#7f169e] to-[#520b88] border-2 border-amber-400 px-3 sm:px-6 flex items-center justify-between text-[11px] sm:text-xs font-black shadow-inner">
          <div className="flex flex-col items-center justify-center gap-0.5 leading-none">
            <span className="text-amber-200 text-[9px] sm:text-[10px]">လက်ကျန်ငွေ</span>
            <span className="text-amber-300 tabular-nums">{coins.toLocaleString()}</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 leading-none">
            <span className="text-amber-200 text-[9px] sm:text-[10px]">ကြေး</span>
            <span className="text-amber-300 tabular-nums">{effectiveBet}</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 leading-none">
            <span className="text-amber-200 text-[9px] sm:text-[10px]">အနိုင်ရရှိသည်</span>
            <span className="text-amber-300 tabular-nums">{lastWin.toLocaleString()}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setRulesPage(0);
            setShowRules(true);
          }}
          className="w-10 h-9 rounded-full bg-gradient-to-b from-sky-300 to-sky-700 border-2 border-white text-white font-black text-base shadow active:scale-95 shrink-0"
          title="Settings / Rules"
        >
          ⚙
        </button>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 flex-1 min-h-0 px-2 sm:px-4 py-1.5 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left column */}
        <div className="hidden sm:flex flex-col justify-between items-center h-full max-h-[460px] w-[124px] md:w-[144px] shrink-0 py-1">
          <button
            type="button"
            onClick={onBackToRooms}
            className="w-9 h-10 rounded-r-lg bg-gradient-to-b from-amber-300 to-amber-700 border border-amber-100 text-stone-950 font-black text-xs shadow self-start"
            title={roomName}
          >
            ▶
          </button>

          <button
            type="button"
            onClick={() => setAnteBet((a) => !a)}
            title="Toggle Ante Bet (Double Chance)"
            className="w-full aspect-square rounded-lg bg-[#1d0a12]/95 border-[3px] border-amber-400 shadow-[0_0_18px_rgba(0,0,0,0.55)] flex flex-col items-center justify-center p-1.5 active:scale-95 transition"
          >
            {activeMultBadge ? (
              <span className="text-xl font-black text-amber-300 tabular-nums">
                {activeMultBadge}x
              </span>
            ) : (
              <span className="text-[10px] font-bold text-amber-200/70">
                {anteBet ? 'ANTE ON' : 'MULT'}
              </span>
            )}
            {freeSpinsLeft > 0 && (
              <span className="mt-1 text-[10px] font-black text-emerald-300">
                FS {freeSpinsLeft}
              </span>
            )}
          </button>

          <div className="h-4" />
        </div>

        {/* Center Board: all 5 rows fit without clipping */}
        <div className="flex-1 min-w-0 max-w-[760px] h-full flex items-center justify-center">
          <div className="w-full h-full max-h-[calc(100dvh-134px)] aspect-[6/5] max-w-full rounded-xl border-[3px] border-amber-300 bg-gradient-to-b from-[#6d28d9]/95 via-[#4a1268]/95 to-[#2e0744]/95 p-1.5 sm:p-2 shadow-[0_10px_30px_rgba(0,0,0,0.6)] flex flex-col">
            <div className="h-6 flex items-center justify-center gap-1.5 text-[10px] sm:text-xs font-black tracking-wide text-amber-200 drop-shadow shrink-0">
              <span>HIT</span>
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gradient-to-b from-lime-300 to-emerald-700 border border-amber-200 text-[10px]">
                🔮
              </span>
              <span>TO MULTIPLY TUMBLE WIN</span>
              {tumbleStep > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-400 text-stone-950 text-[9px]">
                  #{tumbleStep}
                </span>
              )}
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-6 grid-rows-5 gap-1">
              {Array.from({ length: ROWS }, (_, row) =>
                Array.from({ length: COLS }, (_, col) => {
                  const idx = row * COLS + col;
                  const sym = grid[idx];
                  const meta = SYMBOL_META[sym];
                  const mult = multipliers[idx];
                  const isWin = winningIndices.has(idx);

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
                      key={`${idx}-${animKey}-${animPhase}`}
                      style={{ animationDelay: `${delayMs}ms` }}
                      className={`relative min-h-0 min-w-0 rounded-md ${meta.bg} border ${
                        isWin
                          ? 'border-yellow-200 ring-2 ring-amber-300 scale-[1.03] z-10'
                          : `${meta.ring}/40`
                      } flex items-center justify-center p-0.5 overflow-hidden ${animClass}`}
                    >
                      {renderSymbolArtwork(sym)}
                      {mult && (
                        <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-purple-950/90 border border-amber-300 text-[9px] sm:text-[10px] font-black text-amber-300 leading-tight">
                          {mult}x
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="hidden md:flex flex-col items-center justify-between h-full max-h-[460px] w-[150px] lg:w-[175px] shrink-0 pt-1">
          <div className="w-full flex items-center justify-center min-h-[64px]">
            {hasLogoImg ? (
              <img
                src={LOGO_IMAGE_URL}
                alt="Gates of Olympus"
                onError={() => setHasLogoImg(false)}
                className="max-h-[72px] w-auto object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
              />
            ) : (
              <div className="px-2 py-1 rounded-xl bg-amber-950/85 border-2 border-amber-400 text-center">
                <div className="text-[10px] font-black text-amber-200">Gates of</div>
                <div className="text-base font-black text-amber-300 leading-none">OLYMPUS</div>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 w-full flex items-end justify-center">
            {hasZeusImg ? (
              <img
                src={ZEUS_IMAGE_URL}
                alt="Zeus"
                onError={() => setHasZeusImg(false)}
                className="h-full max-h-[340px] w-auto object-contain object-bottom drop-shadow-[0_8px_16px_rgba(0,0,0,0.55)]"
              />
            ) : (
              <div className="text-7xl pb-2 drop-shadow-[0_6px_14px_rgba(250,204,21,0.55)]">⚡</div>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Control Bar */}
      <footer className="relative z-20 h-[62px] px-2 sm:px-3 flex items-center justify-between gap-1.5 sm:gap-2 bg-gradient-to-t from-[#3a055e] via-[#5e0f96] to-[#3c0661] border-t-2 border-amber-400 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setRulesPage(0);
              setShowRules(true);
            }}
            className="w-9 h-9 rounded-lg bg-gradient-to-b from-sky-300 to-blue-700 border border-white font-black text-sm text-white shadow active:scale-95"
          >
            i
          </button>

          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setBetMultiplier((b) => Math.max(10, b - 10))}
            className="w-9 h-9 rounded-lg bg-gradient-to-b from-sky-300 to-blue-700 border border-white font-black text-lg text-white shadow active:scale-95 disabled:opacity-50"
          >
            -
          </button>

          <div className="px-3 h-9 rounded-lg bg-[#1d0530] border-2 border-amber-400 flex items-center justify-center text-sm font-black text-amber-200 tabular-nums">
            {effectiveBet}
          </div>

          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setBetMultiplier((b) => Math.min(1000, b + 10))}
            className="w-9 h-9 rounded-lg bg-gradient-to-b from-sky-300 to-blue-700 border border-white font-black text-lg text-white shadow active:scale-95 disabled:opacity-50"
          >
            +
          </button>

          <div className="hidden sm:flex w-9 h-9 rounded-lg bg-gradient-to-b from-sky-300 to-blue-700 border border-white items-center justify-center text-xs font-black text-white">
            {denomCode || '1C'}
          </div>
        </div>

        <div className="hidden lg:flex flex-1 max-w-[260px] h-9 rounded-lg bg-[#47056b] border-2 border-pink-400/80 items-center justify-center px-2 text-xs font-bold text-amber-200 truncate">
          {bannerText}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setAnteBet((a) => !a)}
            className="hidden sm:flex h-10 px-3 rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-900 border border-sky-300 items-center justify-center text-[11px] font-black text-white shadow active:scale-95"
          >
            ရိုက်ကူးခွဲပြောင်းပါ။
          </button>

          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            className={`h-10 px-3 rounded-lg border text-[11px] font-black shadow active:scale-95 ${
              autoSpin
                ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950 border-white'
                : 'bg-gradient-to-b from-indigo-500 to-indigo-900 text-white border-sky-300'
            }`}
          >
            {autoSpin ? 'ရပ်ရန်' : 'အလိုအလျောက်'}
          </button>

          <button
            type="button"
            disabled={isSpinning}
            onClick={runSpin}
            className="h-11 px-4 sm:px-6 rounded-lg bg-gradient-to-b from-lime-400 via-green-600 to-emerald-800 border-2 border-lime-200 flex flex-col items-center justify-center leading-tight shadow-[0_0_14px_rgba(74,222,128,0.45)] active:scale-95 disabled:opacity-60 transition"
          >
            <span className="text-sm font-black text-white drop-shadow">လှည့်ရန်</span>
            <span className="text-[8px] font-bold text-lime-100 hidden sm:inline">
              အလိုလျောက်သွင်းပြီးနောက်
            </span>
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