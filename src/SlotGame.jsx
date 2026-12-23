'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Application, Assets, Sprite, Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { createSlotSoundEngine } from './soundEngine';
import {
  calculateTotalBet,
  PAYLINES,
  pickRandomSymbol,
  SYMBOL_CONFIGS,
} from './slotLogic';

const WIN_SPIN_LOCK_MS = 1500;
const FREE_TRIGGER_HOLD_MS = 8000;
const BASE_PAYTABLE_BET = 80;
const CANVAS_W = 840;
const CANVAS_H = 440;
const GRID_COLS = 5;
const GRID_ROWS = 4;
const COL_DIVIDER_W = 8;
const GRID_PAD_X = 4;
const GRID_PAD_Y = 3;
const SYMBOL_W = Math.floor((CANVAS_W - GRID_PAD_X * 2 - (GRID_COLS - 1) * COL_DIVIDER_W) / GRID_COLS);
const SYMBOL_H = Math.floor((CANVAS_H - GRID_PAD_Y * 2) / GRID_ROWS);
const GRID_W = GRID_COLS * SYMBOL_W + (GRID_COLS - 1) * COL_DIVIDER_W;
const GRID_H = GRID_ROWS * SYMBOL_H;
const GRID_START_X = (CANVAS_W - GRID_W) / 2;
const GRID_START_Y = (CANVAS_H - GRID_H) / 2;

const BASE_1C_BET_LEVELS = [80, 160, 320, 480, 800];

const DENOMINATIONS = [
  { label: '50C', mult: 50 },
  { label: '20C', mult: 20 },
  { label: '10C', mult: 10 },
  { label: '5C', mult: 5 },
  { label: '1C', mult: 1 },
];

const MARQUEE_DOT_ANGLES = Array.from({ length: 16 }, (_, idx) => (idx * 360) / 16);

const TIER_STYLES = {
  'BIG WIN': {
    primaryText: '#a7f3d0',
    gradientText: 'linear-gradient(180deg, #fef08a 0%, #4ade80 48%, #15803d 100%)',
    strokeShadow: '0 0 22px rgba(34, 197, 94, 0.95), 0 4px 0 #14532d, 0 8px 18px rgba(0, 0, 0, 0.85)',
    glowBg: 'radial-gradient(circle, rgba(74, 222, 128, 0.45) 0%, rgba(21, 128, 61, 0.16) 45%, rgba(0, 0, 0, 0.58) 78%)',
    boxBorder: '#4ade80',
    boxShadow: '0 0 26px rgba(34, 197, 94, 0.65), inset 0 0 12px rgba(255, 255, 255, 0.14)',
    numColor: '#fef08a',
  },
  'SUPER WIN': {
    primaryText: '#e9d5ff',
    gradientText: 'linear-gradient(180deg, #fae8ff 0%, #c084fc 48%, #7e22ce 100%)',
    strokeShadow: '0 0 24px rgba(168, 85, 247, 0.98), 0 4px 0 #4c1d95, 0 8px 20px rgba(0, 0, 0, 0.85)',
    glowBg: 'radial-gradient(circle, rgba(192, 132, 252, 0.48) 0%, rgba(126, 34, 206, 0.2) 45%, rgba(0, 0, 0, 0.62) 78%)',
    boxBorder: '#c084fc',
    boxShadow: '0 0 28px rgba(168, 85, 247, 0.72), inset 0 0 12px rgba(255, 255, 255, 0.14)',
    numColor: '#f5d0fe',
  },
  'MEGA WIN': {
    primaryText: '#fecaca',
    gradientText: 'linear-gradient(180deg, #fef08a 0%, #f87171 48%, #b91c1c 100%)',
    strokeShadow: '0 0 26px rgba(239, 68, 68, 1), 0 4px 0 #7f1d1d, 0 8px 22px rgba(0, 0, 0, 0.9)',
    glowBg: 'radial-gradient(circle, rgba(248, 113, 113, 0.52) 0%, rgba(185, 28, 28, 0.24) 45%, rgba(0, 0, 0, 0.65) 78%)',
    boxBorder: '#f87171',
    boxShadow: '0 0 30px rgba(239, 68, 68, 0.78), inset 0 0 12px rgba(255, 255, 255, 0.16)',
    numColor: '#fde047',
  },
};

const BURST_COINS = [
  { id: 1, tx: '-190px', ty: '-115px', rot: '-25deg', delay: '0s', size: '28px' },
  { id: 2, tx: '195px', ty: '-110px', rot: '28deg', delay: '0.08s', size: '30px' },
  { id: 3, tx: '-220px', ty: '10px', rot: '-18deg', delay: '0.16s', size: '26px' },
  { id: 4, tx: '220px', ty: '15px', rot: '22deg', delay: '0.12s', size: '28px' },
  { id: 5, tx: '-175px', ty: '115px', rot: '-35deg', delay: '0.2s', size: '26px' },
  { id: 6, tx: '180px', ty: '110px', rot: '32deg', delay: '0.18s', size: '30px' },
  { id: 7, tx: '-105px', ty: '-145px', rot: '-15deg', delay: '0.24s', size: '24px' },
  { id: 8, tx: '110px', ty: '-140px', rot: '20deg', delay: '0.28s', size: '25px' },
  { id: 9, tx: '-95px', ty: '140px', rot: '15deg', delay: '0.3s', size: '24px' },
  { id: 10, tx: '105px', ty: '135px', rot: '-22deg', delay: '0.26s', size: '26px' },
  { id: 11, tx: '-255px', ty: '-55px', rot: '-40deg', delay: '0.35s', size: '22px' },
  { id: 12, tx: '255px', ty: '-45px', rot: '38deg', delay: '0.38s', size: '22px' },
];

const PAYTABLE_CREDITS_AT_80 = {
  buffalo: { 5: 250, 4: 100, 3: 50, 2: 10 },
  lion: { 5: 150, 4: 100, 3: 50 },
  elephant: { 5: 150, 4: 100, 3: 50 },
  zebra: { 5: 120, 4: 80, 3: 20 },
  antelope: { 5: 120, 4: 80, 3: 20 },
  ace: { 5: 80, 4: 50, 3: 10 },
  king: { 5: 80, 4: 50, 3: 10 },
  queen: { 5: 60, 4: 20, 3: 5 },
  jack: { 5: 60, 4: 20, 3: 5 },
  ten: { 5: 60, 4: 10, 3: 5 },
  nine: { 5: 60, 4: 10, 3: 5 },
};

const SCATTER_CREDITS_AT_80 = {
  5: 20,
  4: 10,
  3: 2,
};

const isScatterCoinSymbolId = (symId) => {
  const s = String(symId || '').toLowerCase();
  return s.includes('scatter') || s.includes('coin') || s.includes('gold_coin');
};

const isBuffaloSymbolId = (symId) => {
  return String(symId || '').toLowerCase().includes('buffalo');
};

const isWildSymbolId = (symId) => {
  return String(symId || '').toLowerCase().includes('wild');
};

const normalizeSymKey = (symId) => {
  const s = String(symId || '').toLowerCase();
  if (isScatterCoinSymbolId(s)) return 'scatter';
  if (isWildSymbolId(s)) return 'wild';
  if (s.includes('buffalo')) return 'buffalo';
  if (s.includes('lion')) return 'lion';
  if (s.includes('elephant')) return 'elephant';
  if (s.includes('zebra')) return 'zebra';
  if (s.includes('antelope') || s.includes('deer')) return 'antelope';
  if (s === 'a' || s.includes('ace')) return 'ace';
  if (s === 'k' || s.includes('king')) return 'king';
  if (s === 'q' || s.includes('queen')) return 'queen';
  if (s === 'j' || s.includes('jack')) return 'jack';
  if (s === '10' || s.includes('ten')) return 'ten';
  if (s === '9' || s.includes('nine')) return 'nine';
  return s;
};

const getSymbolWeight = (symId) => {
  const norm = normalizeSymKey(symId);
  if (norm === 'buffalo') return 18;
  if (norm === 'lion' || norm === 'elephant') return 15;
  if (norm === 'zebra' || norm === 'antelope') return 14;
  if (norm === 'wild') return 8;
  if (norm === 'scatter') return 6;
  return 4;
};

const getSymbolPayoutTable = (symId) => {
  const key = normalizeSymKey(symId);
  if (PAYTABLE_CREDITS_AT_80[key]) return PAYTABLE_CREDITS_AT_80[key];
  const cfg = SYMBOL_CONFIGS.find((c) => c.id === symId);
  if (cfg?.payouts) {
    return Object.fromEntries(
      Object.entries(cfg.payouts).map(([k, mult]) => [Number(k), mult * BASE_PAYTABLE_BET])
    );
  }
  return { 5: 60, 4: 10, 3: 5 };
};

function evaluateBase1024WaysAndScatter(gridByReel, betAmount) {
  const betScale = betAmount / BASE_PAYTABLE_BET;
  let baseWin = 0;
  const winningCells = [];
  const wildCellsOn234 = [];

  for (let c = 1; c <= 3; c++) {
    (gridByReel[c] || []).forEach((rawSym, rowIdx) => {
      if (isWildSymbolId(rawSym)) {
        wildCellsOn234.push({ col: c, row: rowIdx });
      }
    });
  }

  const regularKeys = Object.keys(PAYTABLE_CREDITS_AT_80);

  for (const symKey of regularKeys) {
    const table = PAYTABLE_CREDITS_AT_80[symKey];
    const minReelMatch = table[2] ? 2 : 3;

    const perReelMatches = gridByReel.map((col, colIdx) => {
      const matches = [];
      col.forEach((rawSym, rowIdx) => {
        const norm = normalizeSymKey(rawSym);
        const canWildSub = norm === 'wild' && colIdx >= 1 && colIdx <= 3;
        if (norm === symKey || canWildSub) {
          matches.push({ col: colIdx, row: rowIdx });
        }
      });
      return matches;
    });

    let consecutiveReels = 0;
    for (let c = 0; c < perReelMatches.length; c++) {
      if (perReelMatches[c].length > 0) {
        consecutiveReels++;
      } else {
        break;
      }
    }

    if (consecutiveReels >= minReelMatch) {
      let payoutCredits = 0;
      for (let len = consecutiveReels; len >= minReelMatch; len--) {
        if (table[len]) {
          payoutCredits = table[len];
          break;
        }
      }

      if (payoutCredits > 0) {
        let waysMultiplier = 1;
        for (let c = 0; c < consecutiveReels; c++) {
          waysMultiplier *= perReelMatches[c].length;
        }

        const winAmount = Math.round(payoutCredits * betScale * waysMultiplier);
        baseWin += winAmount;

        for (let c = 0; c < consecutiveReels; c++) {
          perReelMatches[c].forEach((cell) => winningCells.push(cell));
        }
      }
    }
  }

  const scatterCells = [];
  gridByReel.forEach((col, colIdx) => {
    col.forEach((rawSym, rowIdx) => {
      if (isScatterCoinSymbolId(rawSym)) {
        scatterCells.push({ col: colIdx, row: rowIdx });
      }
    });
  });

  const scatterCount = scatterCells.length;
  if (scatterCount >= 3) {
    const scKey = Math.min(5, scatterCount);
    const scCredits = SCATTER_CREDITS_AT_80[scKey] || 2;
    baseWin += Math.round(scCredits * betScale);
    scatterCells.forEach((cell) => winningCells.push(cell));
  }

  return {
    baseWin,
    winningCells,
    scatterCount,
    scatterCells,
    wildCellsOn234,
  };
}

export const SlotGame = ({ onBack, adminWinConfig = {} }) => {
  const canvasRef = useRef(null);
  const boardBoxRef = useRef(null);
  const gameRef = useRef(null);
  const appRef = useRef(null);
  const reelsRef = useRef([]);
  const texturesRef = useRef({});
  const isReadyRef = useRef(false);
  const activeReelTweensRef = useRef([]);
  const isQuickStoppingRef = useRef(false);
  const countTimerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const winUnlockTimerRef = useRef(null);
  const freeHoldTimerRef = useRef(null);
  const scatterWinStopTimerRef = useRef(null);
  const buffaloChainTimersRef = useRef([]);
  const freeWildStepTimersRef = useRef([]);
  const insufficientTimerRef = useRef(null);
  const winStartedAtRef = useRef(0);
  const pointerStartRef = useRef({ x: 0, y: 0, moved: false });
  const suppressNextClickRef = useRef(false);
  const spinSoundRef = useRef(null);
  const reelDropSoundRef = useRef(null);
  const winSoundRef = useRef(null);
  const scatterSoundRef = useRef(null);
  const scatterWinSoundRef = useRef(null);
  const buffaloSoundRef = useRef(null);
  const eagleSoundRef = useRef(null);
  const sfxAudioCtxRef = useRef(null);
  const scatterAudioBufferRef = useRef(null);
  const buffaloAudioBufferRef = useRef(null);

  const [balance, setBalance] = useState(14218);
  const [activeDenom, setActiveDenom] = useState('1C');
  const [betStepIndex, setBetStepIndex] = useState(0);
  const [showDenomMenu, setShowDenomMenu] = useState(false);
  const [selectedPaylines] = useState(() => PAYLINES.map(({ id }) => id));
  const [isSpinning, setIsSpinning] = useState(false);
  const [isEvaluatingFreeWilds, setIsEvaluatingFreeWilds] = useState(false);
  const [isFreeHoldLock, setIsFreeHoldLock] = useState(false);
  const [isAssetsLoading, setIsAssetsLoading] = useState(true);
  const [isAutoSpin, setIsAutoSpin] = useState(false);
  const [isTurbo, setIsTurbo] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showPaytable, setShowPaytable] = useState(false);
  const [canSpinAfterWin, setCanSpinAfterWin] = useState(true);
  const [insufficientMsg, setInsufficientMsg] = useState('');
  const [isPortrait, setIsPortrait] = useState(false);

  const [freeGamesLeft, setFreeGamesLeft] = useState(0);
  const [freeGamesTotal, setFreeGamesTotal] = useState(0);
  const [freeGamesAccumWin, setFreeGamesAccumWin] = useState(0);
  const [showFreeGamesIntro, setShowFreeGamesIntro] = useState(false);
  const [showTotalWinBanner, setShowTotalWinBanner] = useState(false);
  const [activeWildBadges, setActiveWildBadges] = useState([]);
  const [highlightedScatterCells, setHighlightedScatterCells] = useState([]);
  const [scatterMarqueeActive, setScatterMarqueeActive] = useState(false);

  const [winOverlay, setWinOverlay] = useState({
    active: false,
    tier: 'BIG WIN',
    targetWin: 0,
    displayWin: 0,
    pulseKey: 0,
  });
  const [lastWin, setLastWin] = useState(0);

  useEffect(() => {
    const checkOrientation = () => {
      if (typeof window === 'undefined') return;
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  const tryLockLandscape = useCallback(async () => {
    if (typeof window === 'undefined') return;
    try {
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        await screen.orientation.lock('landscape');
      }
    } catch {
      // ignore
    }
  }, []);

  const handleCardPointerDown = useCallback((e) => {
    const pt = e.touches?.[0] || e;
    pointerStartRef.current = {
      x: pt.clientX || 0,
      y: pt.clientY || 0,
      moved: false,
    };
  }, []);

  const handleCardPointerMove = useCallback((e) => {
    const pt = e.touches?.[0] || e;
    const dx = Math.abs((pt.clientX || 0) - pointerStartRef.current.x);
    const dy = Math.abs((pt.clientY || 0) - pointerStartRef.current.y);
    if (dx > 16 || dy > dx) {
      pointerStartRef.current.moved = true;
      suppressNextClickRef.current = true;
      setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 250);
    }
  }, []);

  const createTapOnlyHandler = useCallback((actionFn) => {
    return (e) => {
      if (suppressNextClickRef.current || pointerStartRef.current.moved) {
        pointerStartRef.current.moved = false;
        suppressNextClickRef.current = false;
        e.preventDefault?.();
        e.stopPropagation?.();
        return;
      }
      actionFn(e);
    };
  }, []);

  const activeDenomObj =
    DENOMINATIONS.find((d) => d.label === activeDenom) || DENOMINATIONS[DENOMINATIONS.length - 1];
  const bet = BASE_1C_BET_LEVELS[betStepIndex] * activeDenomObj.mult;

  const showInsufficientBalanceNotice = useCallback(() => {
    setInsufficientMsg('သင့်တွင်လက်ကျန်ငွေမလုံလောက်ပါငွေဖြည့်ပါ။');
    if (insufficientTimerRef.current) {
      clearTimeout(insufficientTimerRef.current);
    }
    insufficientTimerRef.current = setTimeout(() => {
      setInsufficientMsg('');
      insufficientTimerRef.current = null;
    }, 3200);
  }, []);

  const clearFreeWildStepTimers = useCallback(() => {
    freeWildStepTimersRef.current.forEach((t) => clearTimeout(t));
    freeWildStepTimersRef.current = [];
  }, []);

  const clearFreeTriggerTimers = useCallback(() => {
    if (freeHoldTimerRef.current) {
      clearTimeout(freeHoldTimerRef.current);
      freeHoldTimerRef.current = null;
    }
    if (scatterWinStopTimerRef.current) {
      clearTimeout(scatterWinStopTimerRef.current);
      scatterWinStopTimerRef.current = null;
    }
    setIsFreeHoldLock(false);
  }, []);

  const ensureSfxBuffersReady = useCallback(async () => {
    if (typeof window === 'undefined') return;
    if (!scatterSoundRef.current) {
      scatterSoundRef.current = new Audio('/sounds/scatter.mp3');
      scatterSoundRef.current.preload = 'auto';
      scatterSoundRef.current.load();
    }
    if (!scatterWinSoundRef.current) {
      scatterWinSoundRef.current = new Audio('/sounds/scatter-win.mp3');
      scatterWinSoundRef.current.preload = 'auto';
      scatterWinSoundRef.current.load();
    }
    if (!buffaloSoundRef.current) {
      buffaloSoundRef.current = new Audio('/sounds/buffalo.mp3');
      buffaloSoundRef.current.preload = 'auto';
      buffaloSoundRef.current.load();
    }
    if (!eagleSoundRef.current) {
      eagleSoundRef.current = new Audio('/sounds/eagle.mp3');
      eagleSoundRef.current.preload = 'auto';
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!sfxAudioCtxRef.current) {
      sfxAudioCtxRef.current = new AudioCtx();
    }
    if (sfxAudioCtxRef.current.state === 'suspended') {
      try {
        await sfxAudioCtxRef.current.resume();
      } catch {
        // ignore
      }
    }

    const decodeFile = async (url, targetRef) => {
      if (targetRef.current) return;
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const arrBuf = await res.arrayBuffer();
        targetRef.current = await sfxAudioCtxRef.current.decodeAudioData(arrBuf);
      } catch {
        // ignore
      }
    };

    await Promise.all([
      decodeFile('/sounds/scatter.mp3', scatterAudioBufferRef),
      decodeFile('/sounds/buffalo.mp3', buffaloAudioBufferRef),
    ]);
  }, []);

  useEffect(() => {
    ensureSfxBuffersReady();
  }, [ensureSfxBuffersReady]);

  const clearBuffaloChainTimers = useCallback(() => {
    buffaloChainTimersRef.current.forEach((t) => clearTimeout(t));
    buffaloChainTimersRef.current = [];
  }, []);

  const stopWinSound = useCallback(() => {
    if (winSoundRef.current) {
      winSoundRef.current.pause();
      winSoundRef.current.currentTime = 0;
    }
  }, []);

  const clearWinTimers = useCallback(() => {
    if (countTimerRef.current) {
      clearInterval(countTimerRef.current);
      countTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (winUnlockTimerRef.current) {
      clearTimeout(winUnlockTimerRef.current);
      winUnlockTimerRef.current = null;
    }
  }, []);

  const dismissWinCelebration = useCallback(() => {
    clearWinTimers();
    stopWinSound();
    winStartedAtRef.current = 0;
    setCanSpinAfterWin(true);
    setWinOverlay((prev) => ({ ...prev, active: false }));
  }, [clearWinTimers, stopWinSound]);

  const isMutedRef = useRef(isMuted);
  useEffect(() => {
    isMutedRef.current = isMuted;
    if (isMuted) {
      clearBuffaloChainTimers();
      clearFreeWildStepTimers();
      soundRef.current?.stopBgm();
      if (spinSoundRef.current) {
        spinSoundRef.current.pause();
        spinSoundRef.current.currentTime = 0;
      }
      if (reelDropSoundRef.current) {
        reelDropSoundRef.current.pause();
        reelDropSoundRef.current.currentTime = 0;
      }
      if (scatterSoundRef.current) {
        scatterSoundRef.current.pause();
        scatterSoundRef.current.currentTime = 0;
      }
      if (scatterWinSoundRef.current) {
        scatterWinSoundRef.current.pause();
        scatterWinSoundRef.current.currentTime = 0;
      }
      if (buffaloSoundRef.current) {
        buffaloSoundRef.current.pause();
        buffaloSoundRef.current.currentTime = 0;
      }
      if (eagleSoundRef.current) {
        eagleSoundRef.current.pause();
        eagleSoundRef.current.currentTime = 0;
      }
      stopWinSound();
    }
  }, [isMuted, stopWinSound, clearBuffaloChainTimers, clearFreeWildStepTimers]);

  const soundRef = useRef(null);
  if (!soundRef.current) {
    soundRef.current = createSlotSoundEngine(isMutedRef);
  }

  useEffect(() => {
    return () => {
      soundRef.current?.stopBgm();
      [
        spinSoundRef,
        reelDropSoundRef,
        winSoundRef,
        scatterSoundRef,
        scatterWinSoundRef,
        buffaloSoundRef,
        eagleSoundRef,
      ].forEach((ref) => {
        if (ref.current) {
          ref.current.pause();
          ref.current = null;
        }
      });
      if (sfxAudioCtxRef.current) {
        sfxAudioCtxRef.current.close().catch(() => {});
        sfxAudioCtxRef.current = null;
      }
      if (insufficientTimerRef.current) {
        clearTimeout(insufficientTimerRef.current);
      }
      clearBuffaloChainTimers();
      clearFreeWildStepTimers();
      clearFreeTriggerTimers();
      clearWinTimers();
    };
  }, [
    clearWinTimers,
    clearBuffaloChainTimers,
    clearFreeWildStepTimers,
    clearFreeTriggerTimers,
  ]);

  const playBetStepSound = useCallback(() => {
    if (isMutedRef.current || typeof window === 'undefined') return;
    if (!spinSoundRef.current) {
      spinSoundRef.current = new Audio('/sounds/spin.mp3');
    }
    spinSoundRef.current.volume = 0.75;
    spinSoundRef.current.currentTime = 0;
    spinSoundRef.current.play().catch(() => {});
  }, []);

  const playReelDropSound = useCallback(() => {
    if (isMutedRef.current || typeof window === 'undefined') return;
    if (!reelDropSoundRef.current) {
      reelDropSoundRef.current = new Audio('/sounds/reel-drop.mp3');
    }
    reelDropSoundRef.current.volume = 0.75;
    reelDropSoundRef.current.currentTime = 0;
    reelDropSoundRef.current.play().catch(() => {});
  }, []);

  const playWinSound = useCallback(() => {
    if (isMutedRef.current || typeof window === 'undefined') return;
    if (!winSoundRef.current) {
      winSoundRef.current = new Audio('/sounds/win.mp3');
    }
    winSoundRef.current.volume = 0.85;
    winSoundRef.current.currentTime = 0;
    winSoundRef.current.play().catch(() => {});
  }, []);

  const playSynthScatterTone = useCallback(() => {
    if (isMutedRef.current || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sfxAudioCtxRef.current) {
      sfxAudioCtxRef.current = new AudioCtx();
    }
    const ctx = sfxAudioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const notes = [880, 1174.66, 1567.98];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const startAt = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, startAt);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.04, startAt + 0.24);
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.linearRampToValueAtTime(0.22, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.34);
    });
  }, []);

  const playSingleScatterSound = useCallback(() => {
    if (isMutedRef.current || typeof window === 'undefined') return;

    const ctx = sfxAudioCtxRef.current;
    const buf = scatterAudioBufferRef.current;

    if (ctx && buf) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 0.92;
      src.buffer = buf;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return;
    }

    if (!scatterSoundRef.current) {
      scatterSoundRef.current = new Audio('/sounds/scatter.mp3');
    }
    const clone = scatterSoundRef.current.cloneNode(true);
    clone.volume = 0.92;
    clone.play().catch(() => {
      playSynthScatterTone();
    });
  }, [playSynthScatterTone]);

  const playScatterTriggerSound = useCallback(() => {
    if (isMutedRef.current || typeof window === 'undefined') return;
    if (scatterWinStopTimerRef.current) {
      clearTimeout(scatterWinStopTimerRef.current);
      scatterWinStopTimerRef.current = null;
    }
    if (!scatterWinSoundRef.current) {
      scatterWinSoundRef.current = new Audio('/sounds/scatter-win.mp3');
    }
    const audio = scatterWinSoundRef.current;
    audio.volume = 0.96;
    audio.currentTime = 0;
    audio.play().catch(() => {
      playSynthScatterTone();
    });

    scatterWinStopTimerRef.current = setTimeout(() => {
      if (scatterWinSoundRef.current) {
        scatterWinSoundRef.current.pause();
        scatterWinSoundRef.current.currentTime = 0;
      }
    }, FREE_TRIGGER_HOLD_MS);
  }, [playSynthScatterTone]);

  const playSingleBuffaloSound = useCallback(() => {
    if (isMutedRef.current || typeof window === 'undefined') return;

    const ctx = sfxAudioCtxRef.current;
    const buf = buffaloAudioBufferRef.current;

    if (ctx && buf) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 0.9;
      src.buffer = buf;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return;
    }

    if (!buffaloSoundRef.current) {
      buffaloSoundRef.current = new Audio('/sounds/buffalo.mp3');
    }
    const clone = buffaloSoundRef.current.cloneNode(true);
    clone.volume = 0.9;
    clone.play().catch(() => {});
  }, []);

  const playEagleCrySound = useCallback(() => {
    if (isMutedRef.current || typeof window === 'undefined') return;

    const playSynthEagle = () => {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!sfxAudioCtxRef.current) {
        sfxAudioCtxRef.current = new AudioCtx();
      }
      const ctx = sfxAudioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(2450, now);
      osc1.frequency.exponentialRampToValueAtTime(3900, now + 0.12);
      osc1.frequency.exponentialRampToValueAtTime(2800, now + 0.34);
      osc1.frequency.exponentialRampToValueAtTime(1750, now + 0.62);

      osc2.frequency.setValueAtTime(3650, now);
      osc2.frequency.exponentialRampToValueAtTime(5200, now + 0.14);
      osc2.frequency.exponentialRampToValueAtTime(2400, now + 0.62);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3150, now);
      filter.Q.setValueAtTime(3.2, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.28);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.66);
      osc2.stop(now + 0.66);
    };

    if (!eagleSoundRef.current) {
      eagleSoundRef.current = new Audio('/sounds/eagle.mp3');
    }
    eagleSoundRef.current.volume = 0.95;
    eagleSoundRef.current.currentTime = 0;
    eagleSoundRef.current.play().catch(() => {
      playSynthEagle();
    });
  }, []);

  const playBuffaloForStoppedReel = useCallback(
    (countOnReel) => {
      if (countOnReel <= 0 || isMutedRef.current || typeof window === 'undefined') return;

      const stepGapMs = 140;
      for (let i = 0; i < countOnReel; i++) {
        if (i === 0) {
          playSingleBuffaloSound();
        } else {
          const timer = setTimeout(() => {
            playSingleBuffaloSound();
          }, i * stepGapMs);
          buffaloChainTimersRef.current.push(timer);
        }
      }
    },
    [playSingleBuffaloSound]
  );

  const totalBet = calculateTotalBet(bet, selectedPaylines);

  const triggerWinCelebration = useCallback(
    (tier, finalWin) => {
      clearWinTimers();
      playWinSound();

      const startedAt = Date.now();
      winStartedAtRef.current = startedAt;
      setCanSpinAfterWin(false);

      winUnlockTimerRef.current = setTimeout(() => {
        if (winStartedAtRef.current === startedAt) {
          setCanSpinAfterWin(true);
        }
      }, WIN_SPIN_LOCK_MS);

      setWinOverlay((prev) => ({
        active: true,
        tier,
        targetWin: finalWin,
        displayWin: 0,
        pulseKey: prev.pulseKey + 1,
      }));

      const totalCountMs = isTurbo ? 1800 : 3600;
      const intervalMs = 60;
      const steps = Math.max(10, Math.round(totalCountMs / intervalMs));
      let currentStep = 0;

      countTimerRef.current = setInterval(() => {
        currentStep++;
        const progress = Math.min(1, currentStep / steps);
        const eased = 1 - Math.pow(1 - progress, 2.2);
        const val = Math.round(finalWin * eased);

        soundRef.current?.playCountTick(progress);
        setWinOverlay((prev) => ({
          ...prev,
          displayWin: progress >= 1 ? finalWin : val,
        }));

        if (progress >= 1) {
          clearInterval(countTimerRef.current);
          countTimerRef.current = null;

          hideTimerRef.current = setTimeout(() => {
            stopWinSound();
            winStartedAtRef.current = 0;
            setCanSpinAfterWin(true);
            setWinOverlay((prev) => ({ ...prev, active: false }));
          }, isTurbo ? 450 : 950);
        }
      }, intervalMs);
    },
    [clearWinTimers, playWinSound, stopWinSound, isTurbo]
  );

  const finalizeSpinOutcome = useCallback(
    ({
      finalWin,
      winningCells,
      scatterCells = [],
      stoppedSprites,
      effectiveBet,
      isFreeSpin,
      remainingFreeGamesAfterThisSpin,
      scatterCount,
    }) => {
      activeReelTweensRef.current = [];
      isQuickStoppingRef.current = false;

      if (finalWin > 0) {
        const highlighted = new Set();
        winningCells.forEach(({ col, row }) => {
          const key = `${col}-${row}`;
          if (highlighted.has(key)) return;
          highlighted.add(key);
          const winSprite = stoppedSprites[col]?.[row];
          if (winSprite) {
            gsap.to(winSprite, {
              width: SYMBOL_W * 1.04,
              height: SYMBOL_H * 1.02,
              duration: 0.35,
              yoyo: true,
              repeat: 5,
              ease: 'sine.inOut',
            });
          }
        });

        setLastWin(finalWin);
        setBalance((prev) => prev + finalWin);

        if (isFreeSpin) {
          setFreeGamesAccumWin((prev) => prev + finalWin);
        }

        const forcedTier = adminWinConfig?.forceTier;
        const ratio = finalWin / Math.max(1, effectiveBet);
        if (forcedTier && TIER_STYLES[forcedTier]) {
          triggerWinCelebration(forcedTier, finalWin);
        } else if (ratio >= 20) {
          triggerWinCelebration('MEGA WIN', finalWin);
        } else if (ratio >= 10) {
          triggerWinCelebration('SUPER WIN', finalWin);
        } else if (ratio >= 5) {
          triggerWinCelebration('BIG WIN', finalWin);
        } else {
          soundRef.current?.playCountTick(1);
        }
      }

      if (scatterCount >= 3) {
        clearFreeTriggerTimers();
        const awardedSpins = scatterCount >= 5 ? 20 : scatterCount === 4 ? 15 : 8;
        setHighlightedScatterCells(scatterCells);
        setScatterMarqueeActive(true);
        setIsFreeHoldLock(true);
        playScatterTriggerSound();

        if (!isFreeSpin) {
          setFreeGamesTotal(awardedSpins);
          setFreeGamesLeft(awardedSpins);
          setFreeGamesAccumWin(0);
        } else {
          setFreeGamesTotal((prev) => prev + awardedSpins);
          setFreeGamesLeft((prev) => prev + awardedSpins);
        }
        setShowFreeGamesIntro(true);

        freeHoldTimerRef.current = setTimeout(() => {
          setShowFreeGamesIntro(false);
          setScatterMarqueeActive(false);
          setHighlightedScatterCells([]);
          setIsFreeHoldLock(false);
          freeHoldTimerRef.current = null;
        }, FREE_TRIGGER_HOLD_MS);
      } else if (isFreeSpin && remainingFreeGamesAfterThisSpin === 0) {
        setShowTotalWinBanner(false);
        setFreeGamesTotal(0);
        setFreeGamesAccumWin(0);
      }

      setIsEvaluatingFreeWilds(false);
      setIsSpinning(false);
    },
    [
      adminWinConfig?.forceTier,
      triggerWinCelebration,
      playScatterTriggerSound,
      clearFreeTriggerTimers,
    ]
  );

  const handleStepBack = () => {
    soundRef.current?.playTap(390);
    if (showPaytable) {
      setShowPaytable(false);
      return;
    }
    if (showMenu) {
      setShowMenu(false);
      return;
    }
    if (showDenomMenu) {
      setShowDenomMenu(false);
      return;
    }
    if (isAutoSpin) {
      setIsAutoSpin(false);
    }

    if (typeof onBack === 'function') {
      onBack();
      return;
    }

    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
    } else if (typeof window !== 'undefined') {
      window.location.assign('/?view=home');
    }
  };

  const handleDecreaseBet = () => {
    playBetStepSound();
    setBetStepIndex((prev) =>
      prev <= 0 ? BASE_1C_BET_LEVELS.length - 1 : prev - 1
    );
  };

  const handleIncreaseBet = () => {
    playBetStepSound();
    setBetStepIndex((prev) =>
      prev >= BASE_1C_BET_LEVELS.length - 1 ? 0 : prev + 1
    );
  };

  const handleSelectDenom = (denom) => {
    soundRef.current?.playTap(580);
    setActiveDenom(denom.label);
    setBetStepIndex(0);
    setShowDenomMenu(false);
  };

  const handleSetMaxBet = () => {
    soundRef.current?.playTap(680);
    setActiveDenom('50C');
    setBetStepIndex(BASE_1C_BET_LEVELS.length - 1);
    setShowDenomMenu(false);
  };

  const handleAddCredit = (amount = 500) => {
    soundRef.current?.playTap(620);
    setBalance((prev) => prev + amount);
    setInsufficientMsg('');
  };

  const handleToggleFullscreen = async () => {
    soundRef.current?.playTap(540);
    const target = gameRef.current;
    if (!target) return;
    try {
      if (!document.fullscreenElement) {
        await target.requestFullscreen();
        await tryLockLandscape();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    let active = true;
    reelsRef.current = [];

    const allSymbolIds = SYMBOL_CONFIGS.map((c) => c.id);
    const nonWildIds = allSymbolIds.filter((id) => !isWildSymbolId(id));

    const pickWeightedFromPool = (pool) => {
      const safePool = pool.length > 0 ? pool : allSymbolIds;
      const totalW = safePool.reduce((sum, id) => sum + getSymbolWeight(id), 0);
      let roll = Math.random() * Math.max(1, totalW);
      for (const id of safePool) {
        roll -= getSymbolWeight(id);
        if (roll <= 0) return id;
      }
      return safePool[safePool.length - 1];
    };

    const pickSymbolForReel = (reelIndex) => {
      const allowWild = reelIndex >= 1 && reelIndex <= 3;
      const pool = allowWild ? allSymbolIds : nonWildIds;
      return pickWeightedFromPool(pool);
    };

    async function initPixi() {
      setIsAssetsLoading(true);
      isReadyRef.current = false;

      const app = new Application();
      await app.init({
        width: CANVAS_W,
        height: CANVAS_H,
        backgroundColor: 0x3b1906,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      });

      if (!active) {
        app.destroy(true, { children: true });
        return;
      }
      appRef.current = app;

      if (canvasRef.current) {
        canvasRef.current.innerHTML = '';
        canvasRef.current.appendChild(app.canvas);
        app.canvas.style.width = '100%';
        app.canvas.style.height = '100%';
        app.canvas.style.maxWidth = '100%';
        app.canvas.style.maxHeight = '100%';
        app.canvas.style.display = 'block';
        app.canvas.style.objectFit = 'fill';
      }

      const loadedEntries = await Promise.all(
        SYMBOL_CONFIGS.map(async (cfg) => {
          const texture = await Assets.load({
            src: cfg.url,
            parser: 'loadTextures',
          });
          return [cfg.id, texture];
        })
      );

      if (!active) return;

      const textureMap = Object.fromEntries(loadedEntries);
      texturesRef.current = textureMap;

      const boardBg = new Graphics()
        .rect(0, 0, CANVAS_W, CANVAS_H)
        .fill(0x5c2b0a);
      app.stage.addChild(boardBg);

      for (let i = 0; i < GRID_COLS; i++) {
        const colX = GRID_START_X + i * (SYMBOL_W + COL_DIVIDER_W);
        const colStripBg = new Graphics()
          .rect(colX, GRID_START_Y, SYMBOL_W, GRID_H)
          .fill(0xf7e396);
        app.stage.addChild(colStripBg);
      }

      const reelsContainer = new Container();
      app.stage.addChild(reelsContainer);

      const mask = new Graphics()
        .rect(GRID_START_X, GRID_START_Y, GRID_W, GRID_H)
        .fill(0xffffff);
      app.stage.addChild(mask);
      reelsContainer.mask = mask;

      const totalSpritesPerReel = GRID_ROWS + 3;

      for (let i = 0; i < GRID_COLS; i++) {
        const reelContainer = new Container();
        reelContainer.x = GRID_START_X + i * (SYMBOL_W + COL_DIVIDER_W) + SYMBOL_W / 2;
        reelsContainer.addChild(reelContainer);

        for (let j = 0; j < totalSpritesPerReel; j++) {
          const fallbackPick = pickRandomSymbol();
          const key =
            isWildSymbolId(fallbackPick) && (i < 1 || i > 3)
              ? pickSymbolForReel(i)
              : fallbackPick;

          const sprite = new Sprite(textureMap[key]);
          sprite.anchor.set(0.5);
          sprite.width = SYMBOL_W * 0.99;
          sprite.height = SYMBOL_H * 0.98;
          sprite.x = 0;
          sprite.y = GRID_START_Y + (j - 1) * SYMBOL_H + SYMBOL_H / 2;
          reelContainer.addChild(sprite);
        }

        reelsRef.current.push(reelContainer);

        if (i < GRID_COLS - 1) {
          const dividerX = GRID_START_X + (i + 1) * SYMBOL_W + i * COL_DIVIDER_W;
          const divider = new Graphics()
            .rect(dividerX, GRID_START_Y, COL_DIVIDER_W, GRID_H)
            .fill(0xb87324);
          app.stage.addChild(divider);
        }
      }

      isReadyRef.current = true;
      setIsAssetsLoading(false);
    }

    initPixi().catch((err) => {
      console.error('Failed to initialize Pixi slot game:', err);
      if (active) setIsAssetsLoading(false);
    });

    return () => {
      active = false;
      isReadyRef.current = false;
      reelsRef.current.forEach((reel) => {
        gsap.killTweensOf(reel);
        reel.children.forEach((c) => gsap.killTweensOf(c));
      });
      reelsRef.current = [];
      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
    };
  }, []);

  const handleQuickFinishCurrentSpin = useCallback(() => {
    if (!isSpinning || isQuickStoppingRef.current) return;
    isQuickStoppingRef.current = true;
    setIsAutoSpin(false);
    soundRef.current?.playTap(440);

    activeReelTweensRef.current.forEach(({ tween, reelIndex }) => {
      if (!tween || !tween.isActive()) return;
      tween.delay(reelIndex * 0.02);
      tween.duration(0.12);
      tween.invalidate();
    });
  }, [isSpinning]);

  const handleSpin = useCallback(() => {
    if (isQuickStoppingRef.current) return;
    if (isSpinning) {
      handleQuickFinishCurrentSpin();
      return;
    }
    if (
      isFreeHoldLock ||
      showFreeGamesIntro ||
      isEvaluatingFreeWilds ||
      isAssetsLoading ||
      !isReadyRef.current
    ) {
      return;
    }
    if (winOverlay.active && !canSpinAfterWin) return;

    tryLockLandscape();

    const isFreeSpin = freeGamesLeft > 0;
    const remainingFreeGamesAfterThisSpin = isFreeSpin ? Math.max(0, freeGamesLeft - 1) : 0;

    if (!isFreeSpin && balance < bet) {
      setIsAutoSpin(false);
      soundRef.current?.playTap(240);
      showInsufficientBalanceNotice();
      return;
    }

    const effectiveBet = bet;
    const textureMap = texturesRef.current;

    setInsufficientMsg('');
    ensureSfxBuffersReady();
    clearBuffaloChainTimers();
    clearFreeWildStepTimers();
    clearFreeTriggerTimers();
    setActiveWildBadges([]);
    setScatterMarqueeActive(false);
    setHighlightedScatterCells([]);
    dismissWinCelebration();
    setShowTotalWinBanner(false);
    setShowFreeGamesIntro(false);
    playReelDropSound();
    isQuickStoppingRef.current = false;
    activeReelTweensRef.current = [];
    setIsSpinning(true);

    if (!isFreeSpin) {
      setBalance((prev) => Math.max(0, prev - effectiveBet));
      setLastWin(0);
    } else {
      setFreeGamesLeft(remainingFreeGamesAfterThisSpin);
    }

    const totalSpritesPerReel = GRID_ROWS + 3;
    const loopSpan = SYMBOL_H * totalSpritesPerReel;
    const bottomLimit = GRID_START_Y + (GRID_ROWS + 1) * SYMBOL_H;

    const duration = isTurbo ? 0.55 : isFreeSpin ? 1.65 : 1.15;
    const delayPerReel = isTurbo ? 0.05 : isFreeSpin ? 0.18 : 0.11;

    const stoppedGridByReel = Array.from({ length: reelsRef.current.length }, () => []);
    const stoppedSpritesByReel = Array.from({ length: reelsRef.current.length }, () => []);
    let reel1HasBuffalo = false;
    let buffaloSequenceUnlocked = false;

    const allSymbolIds = SYMBOL_CONFIGS.map((c) => c.id);
    const scatterIds = allSymbolIds.filter((id) => isScatterCoinSymbolId(id));
    const nonWildIds = allSymbolIds.filter((id) => !isWildSymbolId(id));

    const pickWeightedFromPool = (pool) => {
      const safePool = pool.length > 0 ? pool : allSymbolIds;
      const totalW = safePool.reduce((sum, id) => sum + getSymbolWeight(id), 0);
      let roll = Math.random() * Math.max(1, totalW);
      for (const id of safePool) {
        roll -= getSymbolWeight(id);
        if (roll <= 0) return id;
      }
      return safePool[safePool.length - 1];
    };

    const pickValidSymbolForReel = (reelIndex) => {
      const allowWild = reelIndex >= 1 && reelIndex <= 3;
      const pool = allowWild ? allSymbolIds : nonWildIds;
      return pickWeightedFromPool(pool);
    };

    reelsRef.current.forEach((reel) => {
      reel.children.forEach((child) => {
        gsap.killTweensOf(child);
        child.width = SYMBOL_W * 0.99;
        child.height = SYMBOL_H * 0.98;
      });
    });

    reelsRef.current.forEach((reel, reelIndex) => {
      const delay = reelIndex * delayPerReel;

      const currentY = reel.y;
      reel.y = 0;
      reel.children.forEach((child) => {
        child.y += currentY;
      });

      const tween = gsap.to(reel, {
        y: SYMBOL_H * 14,
        duration,
        delay,
        ease: 'power2.out',
        onUpdate: () => {
          reel.children.forEach((child) => {
            const worldY = reel.y + child.y;
            if (worldY > bottomLimit) {
              child.y -= loopSpan;
              const nextKey = pickValidSymbolForReel(reelIndex);
              child.texture = textureMap[nextKey];
            }
          });
        },
        onComplete: () => {
          const bakedY = reel.y;
          reel.y = 0;
          reel.children.forEach((child) => {
            child.y += bakedY;
          });

          const colSprites = Array.from({ length: GRID_ROWS }, (_, row) => {
            const targetY = GRID_START_Y + row * SYMBOL_H + SYMBOL_H / 2;
            const closest = reel.children.reduce(
              (best, child) => {
                const distance = Math.abs(child.y - targetY);
                return distance < best.distance ? { child, distance } : best;
              },
              { child: null, distance: Infinity }
            );
            if (closest.child) {
              closest.child.y = targetY;
            }
            return closest.child;
          });

          const colIds = colSprites.map((sprite) => {
            const symbolKey =
              SYMBOL_CONFIGS.find(({ id }) => textureMap[id] === sprite?.texture)?.id ||
              SYMBOL_CONFIGS[0].id;
            return symbolKey;
          });

          stoppedSpritesByReel[reelIndex] = colSprites;
          stoppedGridByReel[reelIndex] = colIds;

          const scatterOnThisReel = colIds.filter((symId) => isScatterCoinSymbolId(symId)).length;
          if (scatterOnThisReel > 0 && scatterIds.length > 0) {
            playSingleScatterSound();
          }

          const buffalosOnReel = colIds.filter((symId) => isBuffaloSymbolId(symId)).length;
          const buffaloOrWildOnReel = colIds.filter(
            (symId) => isBuffaloSymbolId(symId) || isWildSymbolId(symId)
          ).length;

          if (reelIndex === 0) {
            reel1HasBuffalo = buffalosOnReel >= 1;
          } else if (reelIndex === 1) {
            if (reel1HasBuffalo && buffaloOrWildOnReel >= 1) {
              buffaloSequenceUnlocked = true;
              playBuffaloForStoppedReel(buffaloOrWildOnReel);
            }
          } else if (reelIndex >= 2 && buffaloSequenceUnlocked && buffaloOrWildOnReel > 0) {
            playBuffaloForStoppedReel(buffaloOrWildOnReel);
          }

          soundRef.current?.playReelStop(reelIndex);

          if (reelIndex === reelsRef.current.length - 1) {
            const stoppedSprites = stoppedSpritesByReel;
            const stoppedGrid = stoppedGridByReel;

            const { baseWin, winningCells, scatterCount, scatterCells, wildCellsOn234 } =
              evaluateBase1024WaysAndScatter(stoppedGrid, effectiveBet);

            if (isFreeSpin && baseWin > 0 && wildCellsOn234.length > 0) {
              setIsSpinning(false);
              setIsEvaluatingFreeWilds(true);
              setLastWin(baseWin);

              playEagleCrySound();

              const pool =
                Array.isArray(adminWinConfig?.wildMultiplierPool) &&
                adminWinConfig.wildMultiplierPool.length > 0
                  ? adminWinConfig.wildMultiplierPool
                  : [2, 3];

              const stepGapMs = 1000;
              let currentRunningWin = baseWin;
              const revealedBadges = [];

              wildCellsOn234.forEach((cell, idx) => {
                const mult = pool[idx % pool.length] === 3 ? 3 : 2;
                const t = setTimeout(() => {
                  currentRunningWin = Math.round(currentRunningWin * mult);
                  revealedBadges.push({
                    key: `${cell.col}-${cell.row}-${idx}`,
                    col: cell.col,
                    row: cell.row,
                    mult,
                    runningWin: currentRunningWin,
                  });
                  setActiveWildBadges([...revealedBadges]);
                  setLastWin(currentRunningWin);
                  soundRef.current?.playTap(740 + idx * 110);
                }, (idx + 1) * stepGapMs);
                freeWildStepTimersRef.current.push(t);
              });

              const doneTimer = setTimeout(() => {
                finalizeSpinOutcome({
                  finalWin: currentRunningWin,
                  winningCells,
                  scatterCells,
                  stoppedSprites,
                  effectiveBet,
                  isFreeSpin,
                  remainingFreeGamesAfterThisSpin,
                  scatterCount,
                });
              }, wildCellsOn234.length * stepGapMs + 550);

              freeWildStepTimersRef.current.push(doneTimer);
              return;
            }

            finalizeSpinOutcome({
              finalWin: baseWin,
              winningCells,
              scatterCells,
              stoppedSprites,
              effectiveBet,
              isFreeSpin,
              remainingFreeGamesAfterThisSpin,
              scatterCount,
            });
          }
        },
      });

      activeReelTweensRef.current.push({ tween, reelIndex });
    });
  }, [
    isSpinning,
    isFreeHoldLock,
    showFreeGamesIntro,
    isEvaluatingFreeWilds,
    isAssetsLoading,
    winOverlay.active,
    canSpinAfterWin,
    tryLockLandscape,
    balance,
    bet,
    freeGamesLeft,
    isTurbo,
    adminWinConfig?.wildMultiplierPool,
    handleQuickFinishCurrentSpin,
    finalizeSpinOutcome,
    playReelDropSound,
    playSingleScatterSound,
    playBuffaloForStoppedReel,
    playEagleCrySound,
    ensureSfxBuffersReady,
    clearBuffaloChainTimers,
    clearFreeWildStepTimers,
    clearFreeTriggerTimers,
    dismissWinCelebration,
    showInsufficientBalanceNotice,
  ]);

  useEffect(() => {
    if (
      !isSpinning &&
      !isEvaluatingFreeWilds &&
      !isFreeHoldLock &&
      !isAssetsLoading &&
      !(winOverlay.active && !canSpinAfterWin) &&
      (isAutoSpin || freeGamesLeft > 0) &&
      !showFreeGamesIntro
    ) {
      const waitMs = winOverlay.active
        ? Math.max(isTurbo ? 220 : 650, WIN_SPIN_LOCK_MS)
        : isTurbo
        ? 220
        : freeGamesLeft > 0
        ? 600
        : 520;
      const timer = setTimeout(() => {
        handleSpin();
      }, waitMs);
      return () => clearTimeout(timer);
    }
  }, [
    isSpinning,
    isEvaluatingFreeWilds,
    isFreeHoldLock,
    isAssetsLoading,
    winOverlay.active,
    canSpinAfterWin,
    isAutoSpin,
    freeGamesLeft,
    showFreeGamesIntro,
    handleSpin,
    isTurbo,
  ]);

  const currentFreeGameNumber =
    freeGamesTotal > 0 ? Math.min(freeGamesTotal, freeGamesTotal - freeGamesLeft) : 0;

  const activeTierStyle = TIER_STYLES[winOverlay.tier] || TIER_STYLES['BIG WIN'];
  const isSpinBlockedByWinLock = winOverlay.active && !canSpinAfterWin;
  const isControlsDisabled =
    isSpinning ||
    isEvaluatingFreeWilds ||
    isFreeHoldLock ||
    isAssetsLoading ||
    freeGamesLeft > 0 ||
    isSpinBlockedByWinLock;

  return (
    <div
      ref={gameRef}
      onPointerDown={handleCardPointerDown}
      onPointerMove={handleCardPointerMove}
      onTouchStart={handleCardPointerDown}
      onTouchMove={handleCardPointerMove}
      style={{
        width: '100%',
        height: '100dvh',
        maxWidth: '100vw',
        maxHeight: '100dvh',
        overflowX: 'auto',
        overflowY: 'hidden',
        touchAction: 'pan-x',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background:
          'radial-gradient(circle at 50% 24%, rgba(251, 191, 36, 0.22) 0%, rgba(180, 83, 9, 0.28) 38%, rgba(28, 12, 5, 0.94) 100%), linear-gradient(180deg, #2a1836 0%, #6b2d14 46%, #3a1907 76%, #1b0b04 100%)',
        color: '#fff',
        userSelect: 'none',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        boxSizing: 'border-box',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
          background:
            'radial-gradient(ellipse 75% 28% at 50% 84%, rgba(217, 119, 6, 0.34) 0%, rgba(120, 53, 15, 0.14) 55%, transparent 80%), radial-gradient(ellipse 35% 18% at 14% 72%, rgba(15, 23, 18, 0.55) 0%, transparent 75%), radial-gradient(ellipse 35% 18% at 86% 72%, rgba(15, 23, 18, 0.55) 0%, transparent 75%)',
        }}
      />

      <style>{`
        @keyframes winCoinBurst {
          0% {
            transform: translate(0px, 0px) scale(0.35) rotate(0deg);
            opacity: 0;
          }
          18% {
            opacity: 1;
          }
          80% {
            opacity: 1;
          }
          100% {
            transform: translate(var(--tx), var(--ty)) scale(1.12) rotate(var(--rot));
            opacity: 0;
          }
        }
        @keyframes winTitlePop {
          0% {
            transform: scale(0.45);
            opacity: 0;
          }
          55% {
            transform: scale(1.12);
            opacity: 1;
          }
          80% {
            transform: scale(0.97);
          }
          100% {
            transform: scale(1.03);
            opacity: 1;
          }
        }
        @keyframes winRaySpin {
          0% {
            transform: translate(-50%, -50%) rotate(0deg) scale(0.92);
          }
          50% {
            transform: translate(-50%, -50%) rotate(180deg) scale(1.06);
          }
          100% {
            transform: translate(-50%, -50%) rotate(360deg) scale(0.92);
          }
        }
        @keyframes winSparklePulse {
          0%, 100% {
            transform: scale(0.75) rotate(0deg);
            opacity: 0.5;
          }
          50% {
            transform: scale(1.25) rotate(25deg);
            opacity: 1;
          }
        }
        @keyframes wildSlowMoGlow {
          0% {
            transform: translate(-50%, -50%) scale(0.65);
            opacity: 0.35;
          }
          35% {
            transform: translate(-50%, -50%) scale(1.36);
            opacity: 1;
          }
          70% {
            transform: translate(-50%, -50%) scale(1.18);
            opacity: 0.95;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.26);
            opacity: 1;
          }
        }
        @keyframes freeWildAuraPulse {
          0%, 100% {
            opacity: 0.72;
          }
          50% {
            opacity: 1;
          }
        }
        @keyframes scatterVerticalFlip8s {
          0% {
            transform: translate(-50%, -50%) perspective(520px) rotateY(0deg) scale(1);
          }
          50% {
            transform: translate(-50%, -50%) perspective(520px) rotateY(720deg) scale(1.14);
          }
          100% {
            transform: translate(-50%, -50%) perspective(520px) rotateY(1440deg) scale(1);
          }
        }
        @keyframes scatterMarqueeRotate {
          0% {
            transform: translate(-50%, -50%) rotate(0deg);
          }
          100% {
            transform: translate(-50%, -50%) rotate(360deg);
          }
        }
        @keyframes scatterBulbFlash {
          0%, 100% {
            transform: scale(0.8);
            opacity: 0.45;
            box-shadow: 0 0 4px rgba(254, 240, 138, 0.5);
          }
          50% {
            transform: scale(1.35);
            opacity: 1;
            box-shadow: 0 0 12px rgba(255, 255, 255, 1), 0 0 20px rgba(250, 204, 21, 0.95);
          }
        }
      `}</style>

      <header
        style={{
          height: '44px',
          padding: '0 8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          background:
            'linear-gradient(180deg, #8f1d0c 0%, #c92a0e 48%, #6b1106 100%)',
          borderBottom: '2px solid #f5b942',
          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.55)',
          flexShrink: 0,
          boxSizing: 'border-box',
          zIndex: 20,
          position: 'relative',
        }}
      >
        <button
          type="button"
          onClick={createTapOnlyHandler(handleStepBack)}
          title="Back"
          style={{
            width: '42px',
            height: '32px',
            borderRadius: '8px',
            border: '2px solid #fff0a8',
            background: 'linear-gradient(180deg, #ffd86b 0%, #d4820a 100%)',
            color: '#2b1105',
            fontWeight: 900,
            fontSize: '17px',
            cursor: 'pointer',
            flexShrink: 0,
            boxShadow: '0 2px 5px rgba(0,0,0,0.45)',
          }}
        >
          ↩
        </button>

        <div
          style={{
            flex: 1,
            maxWidth: '720px',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '8px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(180deg, rgba(35, 8, 4, 0.88) 0%, rgba(15, 3, 2, 0.94) 100%)',
              border: '1.5px solid #e5a93c',
              borderRadius: '9px',
              padding: '2px 8px',
              lineHeight: 1.12,
              boxShadow: 'inset 0 1px 4px rgba(255, 215, 110, 0.22)',
              overflow: 'hidden',
            }}
          >
            <div style={{ fontSize: '10px', fontWeight: 900, color: '#ffd86b', letterSpacing: '0.5px' }}>
              CREDIT
            </div>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 900,
                color: '#fff',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              🪙 ${balance.toLocaleString()}
            </div>
          </div>

          <div
            style={{
              background: 'linear-gradient(180deg, rgba(35, 8, 4, 0.88) 0%, rgba(15, 3, 2, 0.94) 100%)',
              border: '1.5px solid #e5a93c',
              borderRadius: '9px',
              padding: '2px 8px',
              lineHeight: 1.12,
              boxShadow: 'inset 0 1px 4px rgba(255, 215, 110, 0.22)',
              overflow: 'hidden',
            }}
          >
            <div style={{ fontSize: '10px', fontWeight: 900, color: '#ffd86b', letterSpacing: '0.5px' }}>
              BET
            </div>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 900,
                color: '#ffe699',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              ${bet.toLocaleString()}
            </div>
          </div>

          <div
            style={{
              background: 'linear-gradient(180deg, rgba(35, 8, 4, 0.88) 0%, rgba(15, 3, 2, 0.94) 100%)',
              border: '1.5px solid #e5a93c',
              borderRadius: '9px',
              padding: '2px 8px',
              lineHeight: 1.12,
              boxShadow: 'inset 0 1px 4px rgba(255, 215, 110, 0.22)',
              overflow: 'hidden',
            }}
          >
            <div style={{ fontSize: '10px', fontWeight: 900, color: '#ffd86b', letterSpacing: '0.5px' }}>
              WIN
            </div>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 900,
                color: '#00ff88',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              ${lastWin.toLocaleString()}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={createTapOnlyHandler(() => {
            soundRef.current?.playTap(500);
            setShowMenu((prev) => !prev);
          })}
          title="Menu"
          style={{
            width: '42px',
            height: '32px',
            borderRadius: '8px',
            border: '2px solid #fff0a8',
            background: 'linear-gradient(180deg, #ffd86b 0%, #d4820a 100%)',
            color: '#2b1105',
            fontWeight: 900,
            fontSize: '16px',
            cursor: 'pointer',
            flexShrink: 0,
            boxShadow: '0 2px 5px rgba(0,0,0,0.45)',
          }}
        >
          ☰
        </button>
      </header>

      <main
        style={{
          flex: 1,
          minHeight: 0,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2px clamp(26px, 6.8vw, 76px) 54px clamp(26px, 6.8vw, 76px)',
          boxSizing: 'border-box',
          position: 'relative',
          overflow: 'hidden',
          zIndex: 5,
        }}
      >
        <div
          ref={boardBoxRef}
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            maxWidth: '100%',
            maxHeight: '100%',
            borderRadius: '6px',
            border: '3px solid #f5b942',
            background: 'linear-gradient(180deg, #5c2b0a 0%, #361604 100%)',
            boxShadow: '0 8px 28px rgba(0, 0, 0, 0.75)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'stretch',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              width: '18px',
              height: '100%',
              flexShrink: 0,
              zIndex: 6,
              background:
                'repeating-linear-gradient(180deg, #d98a1c 0px, #f7c952 8px, #8c4a08 16px, #c47412 24px)',
              borderRight: '2px solid #ffe58f',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'inset -2px 0 6px rgba(0,0,0,0.55)',
            }}
          >
            <div
              style={{
                background: 'linear-gradient(180deg, #b45309, #6b2906)',
                border: '1px solid #fde047',
                borderRadius: '4px',
                padding: '5px 1px',
                writingMode: 'vertical-rl',
                fontSize: '8px',
                fontWeight: 900,
                color: '#fef08a',
                letterSpacing: '0.5px',
                pointerEvents: 'none',
                boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
              }}
            >
              1024 WAYS
            </div>
          </div>

          <div
            ref={canvasRef}
            style={{
              flex: 1,
              width: '100%',
              height: '100%',
              minWidth: 0,
              minHeight: 0,
              display: 'flex',
              alignItems: 'stretch',
              justifyContent: 'stretch',
            }}
          />

          <div
            style={{
              width: '18px',
              height: '100%',
              flexShrink: 0,
              zIndex: 6,
              background:
                'repeating-linear-gradient(180deg, #d98a1c 0px, #f7c952 8px, #8c4a08 16px, #c47412 24px)',
              borderLeft: '2px solid #ffe58f',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'inset 2px 0 6px rgba(0,0,0,0.55)',
            }}
          >
            <div
              style={{
                background: 'linear-gradient(180deg, #b45309, #6b2906)',
                border: '1px solid #fde047',
                borderRadius: '4px',
                padding: '5px 1px',
                writingMode: 'vertical-rl',
                fontSize: '8px',
                fontWeight: 900,
                color: '#fef08a',
                letterSpacing: '0.5px',
                pointerEvents: 'none',
                boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
              }}
            >
              1024 WAYS
            </div>
          </div>

          {scatterMarqueeActive && highlightedScatterCells.length > 0 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 19,
                pointerEvents: 'none',
                background: 'rgba(0, 0, 0, 0.28)',
              }}
            >
              {highlightedScatterCells.map((cell, idx) => {
                const centerX = GRID_START_X + cell.col * (SYMBOL_W + COL_DIVIDER_W) + SYMBOL_W / 2;
                const centerY = GRID_START_Y + cell.row * SYMBOL_H + SYMBOL_H / 2;
                const leftPct = (centerX / CANVAS_W) * 100;
                const topPct = (centerY / CANVAS_H) * 100;

                return (
                  <div
                    key={`scatter-ring-${cell.col}-${cell.row}-${idx}`}
                    style={{
                      position: 'absolute',
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: '92px',
                      height: '92px',
                      transform: 'translate(-50%, -50%)',
                      pointerEvents: 'none',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        width: '88px',
                        height: '88px',
                        borderRadius: '50%',
                        border: '3px solid #fef08a',
                        boxShadow:
                          '0 0 22px rgba(250, 204, 21, 1), 0 0 38px rgba(251, 146, 60, 0.9), inset 0 0 16px rgba(255, 255, 255, 0.8)',
                        animation: 'scatterMarqueeRotate 2.2s linear infinite',
                      }}
                    />
                    {MARQUEE_DOT_ANGLES.map((deg, bulbIdx) => (
                      <span
                        key={bulbIdx}
                        style={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          background: bulbIdx % 2 === 0 ? '#ffffff' : '#fde047',
                          transform: `translate(-50%, -50%) rotate(${deg}deg) translateY(-44px)`,
                          animation: `scatterBulbFlash 0.65s ease-in-out ${bulbIdx * 0.05}s infinite`,
                        }}
                      />
                    ))}
                    <div
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        width: '62px',
                        height: '62px',
                        borderRadius: '50%',
                        background:
                          'radial-gradient(circle at 35% 30%, #fef9c3 0%, #facc15 48%, #b45309 100%)',
                        border: '3px solid #ffffff',
                        boxShadow:
                          '0 0 24px rgba(250, 204, 21, 1), 0 0 42px rgba(234, 179, 8, 0.9)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#3b1502',
                        fontWeight: 900,
                        lineHeight: 1,
                        animation: 'scatterVerticalFlip8s 8s linear 1 forwards',
                      }}
                    >
                      <span style={{ fontSize: '20px' }}>🪙</span>
                      <span style={{ fontSize: '8px', letterSpacing: '0.4px', marginTop: '2px' }}>
                        FREE
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {insufficientMsg && (
            <div
              onClick={createTapOnlyHandler(() => setInsufficientMsg(''))}
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: 30,
                background: 'linear-gradient(180deg, rgba(127, 29, 29, 0.96) 0%, rgba(69, 10, 10, 0.98) 100%)',
                border: '2px solid #fca5a5',
                borderRadius: '12px',
                padding: '12px 20px',
                color: '#fef2f2',
                fontWeight: 900,
                fontSize: '14px',
                textAlign: 'center',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.85)',
                maxWidth: '88%',
                cursor: 'pointer',
              }}
            >
              {insufficientMsg}
            </div>
          )}

          {(isEvaluatingFreeWilds || activeWildBadges.length > 0) && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 18,
                pointerEvents: 'none',
                background:
                  'radial-gradient(circle at 50% 50%, rgba(254, 240, 138, 0.24) 0%, rgba(251, 113, 133, 0.16) 52%, rgba(0, 0, 0, 0.25) 100%)',
                animation: 'freeWildAuraPulse 1s ease-in-out infinite',
              }}
            >
              {activeWildBadges.map((b) => {
                const centerX = GRID_START_X + b.col * (SYMBOL_W + COL_DIVIDER_W) + SYMBOL_W / 2;
                const centerY = GRID_START_Y + b.row * SYMBOL_H + SYMBOL_H / 2;
                const leftPct = (centerX / CANVAS_W) * 100;
                const topPct = (centerY / CANVAS_H) * 100;

                return (
                  <span
                    key={b.key}
                    style={{
                      position: 'absolute',
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      animation: 'wildSlowMoGlow 1s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                      color: b.mult === 3 ? '#fef08a' : '#ffe4e6',
                      textShadow:
                        b.mult === 3
                          ? '0 0 18px rgba(250, 204, 21, 1), 0 0 34px rgba(244, 63, 94, 0.95), 0 2px 8px rgba(0, 0, 0, 0.9)'
                          : '0 0 16px rgba(251, 113, 133, 1), 0 0 30px rgba(254, 240, 138, 0.85), 0 2px 8px rgba(0, 0, 0, 0.9)',
                      fontWeight: 900,
                      fontSize: '34px',
                      lineHeight: 1,
                      letterSpacing: '0.6px',
                      whiteSpace: 'nowrap',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                    }}
                  >
                    {b.mult}x
                  </span>
                );
              })}
            </div>
          )}

          {winOverlay.active && (
            <div
              key={winOverlay.pulseKey}
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 20,
                background: activeTierStyle.glowBg,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  width: '380px',
                  height: '380px',
                  borderRadius: '50%',
                  background:
                    'repeating-conic-gradient(from 0deg, rgba(255,245,170,0.22) 0deg 12deg, transparent 12deg 28deg)',
                  animation: 'winRaySpin 6s linear infinite',
                  pointerEvents: 'none',
                }}
              />

              {BURST_COINS.map((coin) => (
                <div
                  key={coin.id}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    fontSize: coin.size,
                    '--tx': coin.tx,
                    '--ty': coin.ty,
                    '--rot': coin.rot,
                    animation: `winCoinBurst 1.45s cubic-bezier(0.16, 0.88, 0.32, 1) ${coin.delay} infinite`,
                    filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.65))',
                    pointerEvents: 'none',
                  }}
                >
                  🪙
                </div>
              ))}

              <div
                style={{
                  position: 'absolute',
                  top: '22%',
                  left: '26%',
                  fontSize: '22px',
                  animation: 'winSparklePulse 0.9s ease-in-out infinite',
                }}
              >
                ⭐
              </div>
              <div
                style={{
                  position: 'absolute',
                  top: '24%',
                  right: '26%',
                  fontSize: '22px',
                  animation: 'winSparklePulse 0.9s ease-in-out 0.25s infinite',
                }}
              >
                ⭐
              </div>
              <div
                style={{
                  position: 'absolute',
                  top: '44%',
                  left: '20%',
                  fontSize: '18px',
                  animation: 'winSparklePulse 0.8s ease-in-out 0.15s infinite',
                }}
              >
                ✨
              </div>
              <div
                style={{
                  position: 'absolute',
                  top: '42%',
                  right: '20%',
                  fontSize: '18px',
                  animation: 'winSparklePulse 0.8s ease-in-out 0.35s infinite',
                }}
              >
                ✨
              </div>

              <div
                style={{
                  position: 'relative',
                  zIndex: 3,
                  fontSize: 'clamp(36px, 7vw, 66px)',
                  fontWeight: 900,
                  letterSpacing: '3px',
                  lineHeight: 1.04,
                  textTransform: 'uppercase',
                  background: activeTierStyle.gradientText,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: activeTierStyle.strokeShadow,
                  animation: 'winTitlePop 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                  marginBottom: '10px',
                }}
              >
                {winOverlay.tier}
              </div>

              <div
                style={{
                  position: 'relative',
                  zIndex: 3,
                  minWidth: '250px',
                  maxWidth: '82%',
                  padding: '6px 28px',
                  borderRadius: '10px',
                  background: 'linear-gradient(180deg, #14110f 0%, #070606 100%)',
                  border: `3px solid ${activeTierStyle.boxBorder}`,
                  boxShadow: activeTierStyle.boxShadow,
                  textAlign: 'center',
                  fontSize: 'clamp(28px, 5.2vw, 46px)',
                  fontWeight: 900,
                  color: activeTierStyle.numColor,
                  letterSpacing: '1px',
                }}
              >
                {winOverlay.displayWin.toLocaleString()}
              </div>
            </div>
          )}

          {showFreeGamesIntro && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 25,
                background: 'rgba(0,0,0,0.34)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(180deg, #4ade80, #15803d)',
                  border: '2px solid #fef08a',
                  borderRadius: '999px',
                  padding: '4px 18px',
                  fontSize: '13px',
                  fontWeight: 900,
                  color: '#fff',
                  marginBottom: '-10px',
                  zIndex: 2,
                }}
              >
                CONGRATULATIONS!
              </div>
              <div
                style={{
                  background: 'linear-gradient(180deg, #1e1b4b, #0f172a)',
                  border: '3px solid #f59e0b',
                  borderRadius: '14px',
                  padding: '18px 34px',
                  textAlign: 'center',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.8)',
                }}
              >
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#fde68a' }}>YOU WIN</div>
                <div style={{ fontSize: '42px', fontWeight: 900, color: '#fbbf24', lineHeight: 1.05 }}>
                  {freeGamesTotal}
                </div>
                <div style={{ fontSize: '15px', fontWeight: 900, color: '#fff' }}>FREE GAMES</div>
              </div>
            </div>
          )}

          {showTotalWinBanner && (
            <div
              onClick={createTapOnlyHandler(() => setShowTotalWinBanner(false))}
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 25,
                background: 'rgba(0,0,0,0.65)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(180deg, #84cc16, #3f6212)',
                  border: '2px solid #fef08a',
                  borderRadius: '999px',
                  padding: '4px 20px',
                  fontSize: '14px',
                  fontWeight: 900,
                  color: '#fff',
                  marginBottom: '-10px',
                  zIndex: 2,
                }}
              >
                TOTAL WIN
              </div>
              <div
                style={{
                  background: 'linear-gradient(180deg, #1e1b4b, #090d16)',
                  border: '3px solid #f59e0b',
                  borderRadius: '14px',
                  padding: '20px 38px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '40px', fontWeight: 900, color: '#fde047' }}>
                  {freeGamesAccumWin.toLocaleString()}
                </div>
              </div>
            </div>
          )}

          {isAssetsLoading && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(18, 6, 2, 0.85)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
                fontWeight: 800,
                color: '#ffd56b',
              }}
            >
              Loading symbols...
            </div>
          )}
        </div>

        {isPortrait && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 90,
              background: 'rgba(18, 6, 2, 0.94)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '36px', marginBottom: '10px' }}>📱↻</div>
            <div style={{ fontSize: '16px', fontWeight: 900, color: '#ffd56b', marginBottom: '6px' }}>
              ဖုန်းကို အလျားလိုက် (Landscape) စောင်းကိုင်ပါ
            </div>
            <div style={{ fontSize: '12px', color: '#f3e8d2' }}>
              ဂိမ်းအကွက်များ အပြည့်အဝ မြင်ရန် ဖုန်းကို အလျားလိုက် လှည့်ပေးပါ။
            </div>
          </div>
        )}
      </main>

      <footer
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          minHeight: '52px',
          padding: '2px 4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '4px',
          background: 'linear-gradient(180deg, #4b1307 0%, #240702 100%)',
          borderTop: '2px solid #d99326',
          boxSizing: 'border-box',
          zIndex: 50,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0, position: 'relative' }}>
          <button
            type="button"
            disabled={isControlsDisabled}
            onClick={createTapOnlyHandler(handleDecreaseBet)}
            style={{
              width: '36px',
              height: '44px',
              borderRadius: '10px',
              border: '2px solid #ffe082',
              background: 'linear-gradient(180deg, #ffca4b 0%, #c77706 100%)',
              color: '#2b1105',
              fontWeight: 900,
              fontSize: '22px',
              cursor: isControlsDisabled ? 'not-allowed' : 'pointer',
              opacity: isControlsDisabled ? 0.65 : 1,
              flexShrink: 0,
            }}
          >
            -
          </button>

          <div
            style={{
              width: '124px',
              minWidth: '124px',
              maxWidth: '124px',
              height: '44px',
              padding: '2px 6px',
              borderRadius: '8px',
              background: 'rgba(12, 4, 2, 0.88)',
              border: '1px solid rgba(245, 185, 66, 0.6)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1.08,
              overflow: 'hidden',
              boxSizing: 'border-box',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                fontSize: '9px',
                fontWeight: 700,
                color: '#f5d482',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}
            >
              စုစုပေါင်းလောင်းကြေး
            </span>
            <span
              style={{
                fontSize: '14px',
                fontWeight: 900,
                color: '#fff',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}
            >
              {bet.toLocaleString()}
            </span>
            <span
              style={{
                fontSize: '8px',
                color: '#ffcc66',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}
            >
              လောင်းကြေးကို {totalBet.toLocaleString()} ဖြင့်မြှောက်သည်
            </span>
          </div>

          <button
            type="button"
            disabled={isControlsDisabled}
            onClick={createTapOnlyHandler(handleIncreaseBet)}
            style={{
              width: '36px',
              height: '44px',
              borderRadius: '10px',
              border: '2px solid #ffe082',
              background: 'linear-gradient(180deg, #ffca4b 0%, #c77706 100%)',
              color: '#2b1105',
              fontWeight: 900,
              fontSize: '22px',
              cursor: isControlsDisabled ? 'not-allowed' : 'pointer',
              opacity: isControlsDisabled ? 0.65 : 1,
              flexShrink: 0,
            }}
          >
            +
          </button>

          <button
            type="button"
            disabled={isControlsDisabled}
            onClick={createTapOnlyHandler(() => {
              playBetStepSound();
              setShowDenomMenu((prev) => !prev);
            })}
            style={{
              width: '42px',
              height: '44px',
              borderRadius: '10px',
              border: '2px solid #a7f3d0',
              background: 'linear-gradient(180deg, #22c55e 0%, #15803d 100%)',
              color: '#fff',
              fontWeight: 900,
              fontSize: '13px',
              cursor: isControlsDisabled ? 'not-allowed' : 'pointer',
              opacity: isControlsDisabled ? 0.65 : 1,
              flexShrink: 0,
            }}
          >
            {activeDenom}
          </button>

          {showDenomMenu && (
            <div
              style={{
                position: 'absolute',
                bottom: '50px',
                right: 0,
                background: 'rgba(20, 12, 8, 0.96)',
                border: '2px solid #d99326',
                borderRadius: '10px',
                padding: '4px',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                zIndex: 55,
                boxShadow: '0 8px 20px rgba(0,0,0,0.75)',
              }}
            >
              {DENOMINATIONS.map((d) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={createTapOnlyHandler(() => handleSelectDenom(d))}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: activeDenom === d.label ? '1px solid #4ade80' : '1px solid transparent',
                    background: activeDenom === d.label ? '#15803d' : 'transparent',
                    color: activeDenom === d.label ? '#fff' : '#f3e8d2',
                    fontWeight: 800,
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  {d.label} ({(BASE_1C_BET_LEVELS[0] * d.mult).toLocaleString()})
                </button>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            flex: 1,
            width: '190px',
            minWidth: '120px',
            maxWidth: '220px',
            height: '44px',
            borderRadius: '8px',
            background: 'rgba(10, 3, 2, 0.92)',
            border: '2px solid #c98324',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 6px',
            lineHeight: 1.12,
            overflow: 'hidden',
            boxSizing: 'border-box',
          }}
        >
          <span
            style={{
              fontSize: '10px',
              fontWeight: 800,
              color: '#f7d788',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '100%',
            }}
          >
            {freeGamesTotal > 0
              ? `FREE GAME ${currentFreeGameNumber}/${freeGamesTotal}`
              : 'စုစုပေါင်း အနိုင်ရရှိခြင်း'}
          </span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 800,
              color: lastWin > 0 || freeGamesAccumWin > 0 ? '#00ff88' : '#d4b475',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '100%',
            }}
          >
            {isEvaluatingFreeWilds
              ? `WILD တွက်နေသည်: ${lastWin.toLocaleString()}`
              : freeGamesTotal > 0
              ? `အနိုင်ရငွေ: ${freeGamesAccumWin.toLocaleString()}`
              : lastWin > 0
              ? `လောင်းကြေး: ${lastWin.toLocaleString()}`
              : `လောင်းကြေး: ${bet.toLocaleString()}`}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
          <button
            type="button"
            disabled={isControlsDisabled}
            onClick={createTapOnlyHandler(handleSetMaxBet)}
            style={{
              height: '44px',
              padding: '0 12px',
              borderRadius: '11px',
              border: '2px solid #ffe082',
              background: 'linear-gradient(180deg, #ffca4b 0%, #c77706 100%)',
              color: '#2b1105',
              fontWeight: 900,
              fontSize: '10px',
              lineHeight: 1.12,
              cursor: isControlsDisabled ? 'not-allowed' : 'pointer',
              opacity: isControlsDisabled ? 0.65 : 1,
              textAlign: 'center',
              flexShrink: 0,
            }}
          >
            <div>အမြင့်ဆုံး</div>
            <div>လောင်းကြေး</div>
          </button>

          <button
            type="button"
            disabled={
              isAssetsLoading ||
              isFreeHoldLock ||
              isSpinBlockedByWinLock ||
              isEvaluatingFreeWilds
            }
            onClick={createTapOnlyHandler(() => {
              if (
                isFreeHoldLock ||
                isSpinBlockedByWinLock ||
                isEvaluatingFreeWilds
              ) {
                return;
              }
              if (isSpinning) {
                handleQuickFinishCurrentSpin();
                return;
              }
              if (freeGamesLeft > 0) {
                handleSpin();
                return;
              }
              if (balance < bet) {
                setIsAutoSpin(false);
                soundRef.current?.playTap(240);
                showInsufficientBalanceNotice();
                return;
              }
              handleSpin();
            })}
            style={{
              height: '46px',
              padding: '0 20px',
              borderRadius: '11px',
              border: '2px solid #bbf7d0',
              background:
                isAssetsLoading ||
                isFreeHoldLock ||
                isSpinBlockedByWinLock ||
                isEvaluatingFreeWilds
                  ? 'linear-gradient(180deg, #4b5563 0%, #1f2937 100%)'
                  : isSpinning
                  ? 'linear-gradient(180deg, #f59e0b 0%, #b45309 100%)'
                  : 'linear-gradient(180deg, #34d399 0%, #15803d 100%)',
              color: '#fff',
              fontWeight: 900,
              cursor:
                isAssetsLoading ||
                isFreeHoldLock ||
                isSpinBlockedByWinLock ||
                isEvaluatingFreeWilds
                  ? 'not-allowed'
                  : 'pointer',
              opacity:
                isFreeHoldLock || isSpinBlockedByWinLock || isEvaluatingFreeWilds
                  ? 0.72
                  : 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1.12,
              boxShadow: '0 0 14px rgba(34, 197, 94, 0.45)',
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: '14px' }}>
              {isAssetsLoading
                ? 'Loading...'
                : isFreeHoldLock
                ? 'FREE ၈s'
                : isEvaluatingFreeWilds
                ? 'WILD 2x/3x'
                : isSpinning
                ? 'အမြန်ရပ်'
                : isSpinBlockedByWinLock
                ? 'စောင့်ပါ...'
                : freeGamesLeft > 0
                ? 'FREE SPIN'
                : 'လှည့်ပါ'}
            </span>
            <span style={{ fontSize: '8px', fontWeight: 700, color: '#dcfce7' }}>
              {isFreeHoldLock
                ? '၈ စက္ကန့် စောင့်နေသည်'
                : isSpinning
                ? '၁ ချက်နှိပ်ရင် ၅ လိုင်းပြီးမည်'
                : isSpinBlockedByWinLock
                ? '၁.၅ စက္ကန့်'
                : 'အလိုအလျောက်ရပ်တန့်သည်'}
            </span>
          </button>
        </div>
      </footer>

      {showMenu && (
        <div
          onClick={createTapOnlyHandler(() => setShowMenu(false))}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 60,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '90%',
              maxWidth: '340px',
              background: '#240b05',
              border: '2px solid #f5b942',
              borderRadius: '14px',
              padding: '14px',
              display: 'grid',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ color: '#ffd56b', fontSize: '14px' }}>MENU</strong>
              <button
                type="button"
                onClick={createTapOnlyHandler(() => {
                  soundRef.current?.playTap(400);
                  setShowMenu(false);
                })}
                style={{
                  background: '#7f1d1d',
                  color: '#fff',
                  border: '1px solid #fca5a5',
                  borderRadius: '6px',
                  padding: '2px 8px',
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                ✕
              </button>
            </div>

            <button
              type="button"
              onClick={createTapOnlyHandler(() => handleAddCredit(1000))}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #86efac',
                background: '#166534',
                color: '#fff',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              +1,000 Credit ထည့်မည်
            </button>

            <button
              type="button"
              onClick={createTapOnlyHandler(() => {
                soundRef.current?.playTap(560);
                setIsAutoSpin((prev) => !prev);
              })}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #fde047',
                background: isAutoSpin ? '#ca8a04' : '#3f1d0b',
                color: '#fff',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Auto Spin: {isAutoSpin ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={createTapOnlyHandler(() => {
                soundRef.current?.playTap(620);
                setIsTurbo((prev) => !prev);
              })}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #fde047',
                background: isTurbo ? '#ca8a04' : '#3f1d0b',
                color: '#fff',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Turbo: {isTurbo ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={createTapOnlyHandler(() => setIsMuted((prev) => !prev))}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #fde047',
                background: '#3f1d0b',
                color: '#fff',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Sound: {isMuted ? 'MUTED' : 'ON'}
            </button>

            <button
              type="button"
              onClick={createTapOnlyHandler(() => {
                soundRef.current?.playTap(520);
                setShowMenu(false);
                setShowPaytable(true);
              })}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #fde047',
                background: '#3f1d0b',
                color: '#ffd56b',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Paytable ကြည့်မည်
            </button>

            <button
              type="button"
              onClick={createTapOnlyHandler(handleToggleFullscreen)}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #fde047',
                background: '#3f1d0b',
                color: '#fff',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </button>
          </div>
        </div>
      )}

      {showPaytable && (
        <div
          onClick={createTapOnlyHandler(() => setShowPaytable(false))}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.82)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 70,
            padding: '12px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              maxHeight: '80vh',
              overflowY: 'auto',
              background: '#1f0b05',
              border: '2px solid #f5b942',
              borderRadius: '14px',
              padding: '14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <strong style={{ color: '#ffd56b', fontSize: '15px' }}>Paytable</strong>
              <button
                type="button"
                onClick={createTapOnlyHandler(() => {
                  soundRef.current?.playTap(400);
                  setShowPaytable(false);
                })}
                style={{
                  background: '#7f1d1d',
                  color: '#fff',
                  border: '1px solid #fca5a5',
                  borderRadius: '6px',
                  padding: '2px 8px',
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gap: '8px' }}>
              {SYMBOL_CONFIGS.map((s) => {
                const table = getSymbolPayoutTable(s.id);
                const scale = bet / BASE_PAYTABLE_BET;
                return (
                  <div
                    key={s.id}
                    style={{
                      background: '#120502',
                      border: '1px solid rgba(245,185,66,0.35)',
                      borderRadius: '8px',
                      padding: '8px',
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '12px', color: '#ffe699', marginBottom: '6px' }}>
                      {s.label || s.id.toUpperCase()}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', textAlign: 'center' }}>
                      {[5, 4, 3].map((cnt) => (
                        <div key={cnt} style={{ background: '#260d06', borderRadius: '6px', padding: '4px' }}>
                          <div style={{ fontSize: '10px', color: '#d6b372' }}>{cnt}x</div>
                          <div style={{ fontSize: '12px', fontWeight: 800, color: '#00ff88' }}>
                            ${Math.round((table[cnt] || 0) * scale).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SlotGame;