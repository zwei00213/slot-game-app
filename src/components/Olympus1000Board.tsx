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

const BG_IMAGE_URL = '/games/demo-cascade/assets/olympus-bg.jpg';
const LOGO_IMAGE_URL = '/games/demo-cascade/assets/olympus-logo.png';
const ZEUS_VIDEO_URL = '/games/demo-cascade/assets/zeus-right.mp4';
const ZEUS_FALLBACK_URL = '/games/demo-cascade/assets/zeus-right.png';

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

const ZeusChromaVideo: React.FC<{
  src: string;
  fallbackSrc: string;
}> = ({ src, fallbackSrc }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const [isMobileView, setIsMobileView] = useState(false);
  const [useFallback, setUseFallback] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const [fallbackRetry, setFallbackRetry] = useState(0);
  const [fallbackBroken, setFallbackBroken] = useState(false);

  useEffect(() => {
    const checkViewport = () => {
      const mobileUa =
        typeof navigator !== 'undefined' &&
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      const narrowScreen = typeof window !== 'undefined' && window.innerWidth < 768;
      setIsMobileView(mobileUa || narrowScreen);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  useEffect(() => {
    if (isMobileView || useFallback) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    if (!offscreenRef.current) {
      offscreenRef.current = document.createElement('canvas');
    }
    const offscreen = offscreenRef.current;
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return;

    let rafId = 0;
    let disposed = false;
    let frameReceived = false;
    let seekingLoop = false;

    const fallbackTimer = setTimeout(() => {
      if (!disposed && !frameReceived) {
        setUseFallback(true);
      }
    }, 2400);

    const ensurePlay = () => {
      video.muted = true;
      video.defaultMuted = true;
      const p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (!disposed && !frameReceived) {
            setUseFallback(true);
          }
        });
      }
    };

    const handleEnded = () => {
      try {
        seekingLoop = true;
        video.currentTime = 0.04;
        ensurePlay();
      } catch {
        seekingLoop = false;
      }
    };

    const handleSeeked = () => {
      seekingLoop = false;
      ensurePlay();
    };

    const renderFrame = () => {
      if (disposed) return;

      if (!seekingLoop && video.paused && !video.ended) {
        ensurePlay();
      }

      if (
        !seekingLoop &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0
      ) {
        if (offscreen.width !== video.videoWidth || offscreen.height !== video.videoHeight) {
          offscreen.width = video.videoWidth;
          offscreen.height = video.videoHeight;
        }
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        offCtx.clearRect(0, 0, offscreen.width, offscreen.height);
        offCtx.drawImage(video, 0, 0, offscreen.width, offscreen.height);

        const frame = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
        const data = frame.data;

        let nonBlackCount = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          if (r > 18 || g > 18 || b > 18) {
            nonBlackCount += 1;
          }

          if (g > 95 && g - r > 35 && g - b > 35) {
            const spill = Math.min(1, (g - Math.max(r, b)) / 90);
            data[i + 3] = Math.round(data[i + 3] * (1 - spill));
          }
        }

        if (nonBlackCount > 400) {
          offCtx.putImageData(frame, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(offscreen, 0, 0);
          frameReceived = true;
          setHasFrame(true);
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    video.addEventListener('ended', handleEnded);
    video.addEventListener('seeked', handleSeeked);
    video.addEventListener('loadeddata', ensurePlay);
    ensurePlay();
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      clearTimeout(fallbackTimer);
      cancelAnimationFrame(rafId);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('seeked', handleSeeked);
      video.removeEventListener('loadeddata', ensurePlay);
    };
  }, [isMobileView, useFallback]);

  const resolvedFallbackSrc =
    fallbackRetry > 0 ? `${fallbackSrc}?v=${fallbackRetry}` : fallbackSrc;

  const fallbackElement = !fallbackBroken ? (
    <img
      src={resolvedFallbackSrc}
      alt="Zeus"
      draggable={false}
      onError={() => {
        if (fallbackRetry < 2) {
          setFallbackRetry((r) => r + 1);
        } else {
          setFallbackBroken(true);
        }
      }}
      className="h-full w-full object-contain object-bottom pointer-events-none select-none drop-shadow-[0_12px_20px_rgba(0,0,0,0.68)]"
    />
  ) : (
    <span className="text-6xl select-none" aria-hidden="true">
      ⚡
    </span>
  );

  if (isMobileView || useFallback) {
    return (
      <div className="relative h-full w-full flex items-end justify-center olympus-zeus-float">
        {fallbackElement}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full flex items-end justify-center olympus-zeus-float">
      <video
        ref={videoRef}
        src={src}
        autoPlay
        muted
        playsInline
        preload="metadata"
        onError={() => setUseFallback(true)}
        className="sr-only"
        aria-hidden="true"
      />
      {!hasFrame && fallbackElement}
      <canvas
        ref={canvasRef}
        className={`h-full w-full object-contain object-bottom pointer-events-none select-none drop-shadow-[0_12px_20px_rgba(0,0,0,0.68)] ${
          hasFrame ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />
    </div>
  );
};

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
  const [hasLogoImg, setHasLogoImg] = useState<boolean>(true);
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

  const renderSymbolArtwork = (sym: SymbolId, isWin = false, sizeClass = 'text-3xl') => {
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
          className={`w-[97%] h-[97%] object-contain pointer-events-none select-none transition-transform duration-150 drop-shadow-[0_4px_8px_rgba(0,0,0,0.72)] ${
            isWin ? 'scale-110' : 'scale-100'
          }`}
        />
      );
    }
    return (
      <span className={`${sizeClass} leading-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.72)]`}>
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
    let sequenceMultSum = 0;
    let step = 0;
    let scatterRetrigger = 0;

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
        setFreeSpinsLeft(15);
        setTotalFreeMultiplier(0);
        setBannerText('4+ SCATTER! 15 FREE SPINS');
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
      className="relative h-full min-h-[100dvh] w-full flex flex-col justify-between select-none text-white overflow-hidden"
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
        @keyframes olympusZeusFloat {
          0%, 100% { transform: translateY(4px); }
          50% { transform: translateY(-12px); }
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
        .olympus-zeus-float {
          animation: olympusZeusFloat 3.4s ease-in-out infinite;
          will-change: transform;
        }
      `}</style>

      {/* Top HUD */}
      <header className="relative z-20 h-[66px] px-4 flex items-center justify-between gap-3 bg-gradient-to-b from-[#4a0e78] via-[#2c054a] to-[#1a022e] border-b-2 border-amber-400 shrink-0">
        <button
          type="button"
          onClick={onBackToLobby}
          className="w-13 h-12 px-3 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 border-2 border-amber-100 text-stone-950 font-black text-2xl shadow active:scale-95 shrink-0"
          title="Lobby"
        >
          🏠
        </button>

        <div className="flex-1 max-w-[920px] h-13 rounded-full bg-gradient-to-r from-[#520b88] via-[#7f169e] to-[#520b88] border-2 border-amber-400 px-7 flex items-center justify-between font-black shadow-inner">
          <div className="flex flex-col items-center justify-center gap-0.5 leading-none">
            <span className="text-amber-200 text-sm">လက်ကျန်ငွေ</span>
            <span className="text-amber-300 text-lg tabular-nums">{coins.toLocaleString()}</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 leading-none">
            <span className="text-amber-200 text-sm">ကြေး</span>
            <span className="text-amber-300 text-lg tabular-nums">{effectiveBet}</span>
          </div>
          <div className="flex flex-col items-center justify-center gap-0.5 leading-none">
            <span className="text-amber-200 text-sm">အနိုင်ရရှိသည်</span>
            <span className="text-amber-300 text-lg tabular-nums">{lastWin.toLocaleString()}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setRulesPage(0);
            setShowRules(true);
          }}
          className="w-13 h-12 px-3 rounded-full bg-gradient-to-b from-sky-300 to-sky-700 border-2 border-white text-white font-black text-2xl shadow active:scale-95 shrink-0"
          title="Settings / Rules"
        >
          ⚙
        </button>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 flex-1 min-h-0 px-2 py-1 flex items-stretch justify-between gap-2 overflow-visible">
        {/* Left column */}
        <div className="flex flex-col justify-between items-center h-full w-[136px] shrink-0 py-1">
          <button
            type="button"
            onClick={onBackToRooms}
            className="w-11 h-12 rounded-r-xl bg-gradient-to-b from-amber-300 to-amber-700 border-2 border-amber-100 text-stone-950 font-black text-base shadow self-start"
            title={roomName}
          >
            ▶
          </button>

          <button
            type="button"
            onClick={() => setAnteBet((a) => !a)}
            title="Toggle Ante Bet (Double Chance)"
            className="w-[132px] h-[132px] rounded-xl bg-[#240a16]/95 border-[3px] border-amber-400 shadow-[0_0_22px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center p-2 active:scale-95 transition"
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
          </button>
        </div>

        {/* Center Board */}
        <div className="flex-1 min-w-0 h-full flex items-center justify-center">
          <div className="w-full h-full max-w-[1040px] rounded-xl border-[4px] border-amber-300 bg-gradient-to-b from-[#5b177a]/95 via-[#430d61]/95 to-[#2b0642]/95 p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.65)] flex flex-col">
            <div className="h-8 flex items-center justify-center gap-2 text-base font-black tracking-wide text-amber-200 drop-shadow shrink-0 whitespace-nowrap">
              <span className="text-amber-300">4X</span>
              <span className="inline-flex items-center justify-center px-2 h-6 rounded bg-gradient-to-b from-amber-300 to-amber-700 border border-white text-stone-950 text-xs font-black">
                SCATTER
              </span>
              <span className="text-amber-100">WINS FREE SPINS</span>
              {tumbleStep > 0 && (
                <span className="ml-1 px-2 py-0.5 rounded bg-amber-400 text-stone-950 text-xs">
                  #{tumbleStep}
                </span>
              )}
            </div>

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
                          className={`relative min-h-0 min-w-0 h-full flex items-center justify-center p-0.5 overflow-hidden ${
                            isWin ? 'bg-amber-300/25 ring-2 ring-inset ring-amber-200 z-10' : ''
                          }`}
                        >
                          {renderSymbolArtwork(sym, isWin)}
                          {mult && (
                            <span className="absolute bottom-0.5 right-0.5 px-1.5 py-0.5 rounded bg-purple-950/95 border border-amber-300 text-xs font-black text-amber-300 leading-none z-20">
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

        {/* Right column: Logo + Full 5-row floating Zeus */}
        <div className="flex flex-col items-center justify-between h-full w-[228px] shrink-0 pt-0.5 pb-0 overflow-visible">
          <div className="w-full flex items-center justify-center h-[52px] shrink-0">
            {hasLogoImg ? (
              <img
                src={LOGO_IMAGE_URL}
                alt="Gates of Olympus"
                onError={() => setHasLogoImg(false)}
                className="max-h-[48px] w-auto object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.7)]"
              />
            ) : (
              <div className="px-3 py-1 rounded-xl bg-amber-950/85 border-2 border-amber-400 text-center">
                <div className="text-xs font-black text-amber-200">Gates of</div>
                <div className="text-lg font-black text-amber-300 leading-none">OLYMPUS</div>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 w-full flex items-end justify-center overflow-visible">
            <ZeusChromaVideo src={ZEUS_VIDEO_URL} fallbackSrc={ZEUS_FALLBACK_URL} />
          </div>
        </div>
      </main>

      {/* Bottom Control Bar */}
      <footer className="relative z-20 h-[76px] px-4 flex items-center justify-between gap-2.5 bg-gradient-to-t from-[#3a055e] via-[#5e0f96] to-[#3c0661] border-t-2 border-amber-400 shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setRulesPage(0);
              setShowRules(true);
            }}
            className="w-13 h-13 rounded-xl bg-gradient-to-b from-sky-300 to-blue-700 border-2 border-white font-black text-2xl text-white shadow active:scale-95"
          >
            i
          </button>

          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setBetMultiplier((b) => Math.max(10, b - 10))}
            className="w-13 h-13 rounded-xl bg-gradient-to-b from-sky-300 to-blue-700 border-2 border-white font-black text-3xl text-white shadow active:scale-95 disabled:opacity-50"
          >
            -
          </button>

          <div className="px-5 h-13 rounded-xl bg-[#1d0530] border-2 border-amber-400 flex items-center justify-center text-xl font-black text-amber-200 tabular-nums">
            {effectiveBet}
          </div>

          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setBetMultiplier((b) => Math.min(1000, b + 10))}
            className="w-13 h-13 rounded-xl bg-gradient-to-b from-sky-300 to-blue-700 border-2 border-white font-black text-3xl text-white shadow active:scale-95 disabled:opacity-50"
          >
            +
          </button>

          <div className="flex w-13 h-13 rounded-xl bg-gradient-to-b from-sky-300 to-blue-700 border-2 border-white items-center justify-center text-sm font-black text-white">
            {denomCode || '1C'}
          </div>
        </div>

        <div className="flex-1 max-w-[320px] h-13 rounded-xl bg-[#47056b] border-2 border-pink-400/80 flex items-center justify-center px-4 text-sm font-black text-amber-200 truncate">
          {bannerText}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={isSpinning}
            onClick={() => setAnteBet((a) => !a)}
            className="h-13 px-4 rounded-xl bg-gradient-to-b from-indigo-500 to-indigo-900 border-2 border-sky-300 flex items-center justify-center text-sm font-black text-white shadow active:scale-95"
          >
            လိုက်ခွဲပြောင်းပါ
          </button>

          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            className={`h-13 px-4 rounded-xl border-2 text-sm font-black shadow active:scale-95 ${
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
            className="h-15 px-7 rounded-xl bg-gradient-to-b from-lime-400 via-green-600 to-emerald-800 border-2 border-lime-200 flex flex-col items-center justify-center leading-tight shadow-[0_0_16px_rgba(74,222,128,0.5)] active:scale-95 disabled:opacity-60 transition"
          >
            <span className="text-lg font-black text-white drop-shadow">လှည့်ရန်</span>
            <span className="text-[10px] font-bold text-lime-100">အလိုအလျောက်လှည့်နိုင်ပါသည်</span>
          </button>
        </div>
      </footer>

      {showRules && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
          <div className="w-full max-w-2xl rounded-2xl bg-[#24063a] border-2 border-amber-400 p-4 flex flex-col gap-3">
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
              <div className="grid grid-cols-3 gap-2 text-xs">
                {(Object.keys(PAYTABLE) as Exclude<SymbolId, 'scatter'>[]).map((sym) => {
                  const [p8, p10, p12] = PAYTABLE[sym];
                  return (
                    <div
                      key={sym}
                      className="rounded-lg bg-white/10 border border-white/15 p-2 flex items-center gap-2"
                    >
                      <div className="w-10 h-10 flex items-center justify-center shrink-0">
                        {renderSymbolArtwork(sym, false, 'text-2xl')}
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
                <div className="col-span-3 rounded-lg bg-amber-500/20 border border-amber-300/60 p-2 text-xs">
                  <strong>SCATTER (⚡):</strong> 6 = 2000 · 5 = 100 · 4 = 60 (Any position)
                </div>
              </div>
            )}

            {rulesPage === 1 && (
              <div className="space-y-2 text-sm text-slate-100 leading-relaxed">
                <div className="font-black text-amber-300">TUMBLE FEATURE</div>
                <p>အနိုင်ရသော symbol များ ပျောက်သွားပြီး အပေါ်မှ symbol အသစ်များ ဆက်တိုက်ကျလာပါမည်။</p>
                <div className="font-black text-amber-300">MULTIPLIER ORBS</div>
                <p>2x မှ 1000x ထိ မြှောက်ကိန်းများ ပါဝင်ပြီး tumble အနိုင်ရမှ ပေါင်းထည့်ပေးပါမည်။</p>
              </div>
            )}

            {rulesPage === 2 && (
              <div className="space-y-2 text-sm text-slate-100 leading-relaxed">
                <div className="font-black text-amber-300">FREE SPINS & BUY FEATURE</div>
                <p>SCATTER 4 ခုရလျှင် 15 Free Spins ရရှိပါမည်။</p>
                <div className="font-black text-amber-300">DOUBLE CHANCE (ANTE BET)</div>
                <p>Bet ကို 25% တိုးပြီး SCATTER ထွက်နိုင်ခြေ ပိုများစေပါသည်။</p>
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