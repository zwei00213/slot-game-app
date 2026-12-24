'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import EntryScreen from '../src/components/EntryScreen';

const SlotGame = dynamic(
  () => import('../src/SlotGame').then((mod) => mod.SlotGame ?? mod.default),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen w-full bg-[#120502] text-amber-300 flex items-center justify-center text-sm font-bold">
        Loading Slot Game...
      </div>
    ),
  }
);

type GameCardItem = {
  id: string;
  title: string;
  imageUrl: string;
  baseBonusTop?: number;
  baseBonusBottom?: number;
  stepTop?: number;
  stepBottom?: number;
  frameColor: 'gold' | 'purple';
  isBuffaloGame?: boolean;
  bgmUrl?: string;
  synthTheme: {
    baseFreq: number;
    stepMs: number;
    wave: OscillatorType;
    notes: number[];
  };
};

const LOBBY_BGM_CONFIG = {
  bgmUrl: '/sounds/lobby.mp3',
  stepMs: 360,
  wave: 'triangle' as OscillatorType,
  notes: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 440.0],
};

const GAME_CARDS_9: GameCardItem[] = [
  {
    id: 'card-1',
    title: 'GAME CARD 1',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/7fbe33ab-ed7f-4690-a84d-f82783a34413',
    frameColor: 'gold',
    bgmUrl: '',
    synthTheme: {
      baseFreq: 1.0,
      stepMs: 280,
      wave: 'sawtooth',
      notes: [220, 277.18, 329.63, 440, 329.63, 277.18],
    },
  },
  {
    id: 'african-buffalo',
    title: 'AFRICAN BUFFALO',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/2c892578-5715-4db9-a07a-1861249f0052',
    frameColor: 'purple',
    isBuffaloGame: true,
    bgmUrl: '/sounds/bgm.mp3',
    synthTheme: {
      baseFreq: 1.0,
      stepMs: 320,
      wave: 'sawtooth',
      notes: [146.83, 196.0, 220.0, 293.66, 220.0, 174.61],
    },
  },
  {
    id: 'card-3',
    title: 'GAME CARD 3',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/Gemini_Generated_Image_ej3qzfej3qzfej3q',
    baseBonusTop: 15504088,
    baseBonusBottom: 6064513,
    stepTop: 19,
    stepBottom: 11,
    frameColor: 'purple',
    bgmUrl: '',
    synthTheme: {
      baseFreq: 1.0,
      stepMs: 250,
      wave: 'square',
      notes: [329.63, 392.0, 493.88, 659.25, 493.88, 392.0],
    },
  },
  {
    id: 'card-4',
    title: 'GAME CARD 4',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/56ab32d2-abc3-4b29-ab50-365102e82234',
    baseBonusTop: 15221034,
    baseBonusBottom: 5320792,
    stepTop: 13,
    stepBottom: 7,
    frameColor: 'purple',
    bgmUrl: '',
    synthTheme: {
      baseFreq: 1.0,
      stepMs: 300,
      wave: 'triangle',
      notes: [293.66, 369.99, 440.0, 587.33, 440.0, 369.99],
    },
  },
  {
    id: 'card-5',
    title: 'GAME CARD 5',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/Gemini_Generated_Image_udd0iaudd0iaudd0',
    baseBonusTop: 15304514,
    baseBonusBottom: 5482148,
    stepTop: 17,
    stepBottom: 9,
    frameColor: 'purple',
    bgmUrl: '',
    synthTheme: {
      baseFreq: 1.0,
      stepMs: 270,
      wave: 'sine',
      notes: [349.23, 440.0, 523.25, 698.46, 523.25, 440.0],
    },
  },
  {
    id: 'card-6',
    title: 'GAME CARD 6',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/Gemini_Generated_Image_d4yncrd4yncrd4yn',
    baseBonusTop: 9861458,
    baseBonusBottom: 4138286,
    stepTop: 14,
    stepBottom: 8,
    frameColor: 'purple',
    bgmUrl: '',
    synthTheme: {
      baseFreq: 1.0,
      stepMs: 290,
      wave: 'sawtooth',
      notes: [246.94, 311.13, 369.99, 493.88, 369.99, 311.13],
    },
  },
  {
    id: 'card-7',
    title: 'GAME CARD 7',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/Gemini_Generated_Image_nkep8dnkep8dnkep',
    baseBonusTop: 15298679,
    baseBonusBottom: 5478647,
    stepTop: 12,
    stepBottom: 6,
    frameColor: 'gold',
    bgmUrl: '',
    synthTheme: {
      baseFreq: 1.0,
      stepMs: 260,
      wave: 'square',
      notes: [261.63, 392.0, 523.25, 587.33, 523.25, 392.0],
    },
  },
  {
    id: 'card-8',
    title: 'GAME CARD 8',
    imageUrl: '',
    frameColor: 'purple',
    bgmUrl: '',
    synthTheme: {
      baseFreq: 1.0,
      stepMs: 310,
      wave: 'triangle',
      notes: [196.0, 246.94, 293.66, 392.0, 293.66, 246.94],
    },
  },
  {
    id: 'card-9',
    title: 'GAME CARD 9',
    imageUrl: '',
    frameColor: 'gold',
    bgmUrl: '',
    synthTheme: {
      baseFreq: 1.0,
      stepMs: 240,
      wave: 'sine',
      notes: [392.0, 493.88, 587.33, 783.99, 587.33, 493.88],
    },
  },
];

const BUFFALO_ROOMS_10 = Array.from({ length: 10 }, (_, idx) => {
  const roomNo = idx + 1;
  const denoms = ['1C', '5C', '10C', '20C', '50C'];
  const bets = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
  return {
    id: `buffalo-room-${roomNo}`,
    name: `Buffalo Room ${roomNo}`,
    denomCode: denoms[idx % denoms.length],
    betAmount: bets[idx],
  };
});

function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export default function HomePage() {
  const [stage, setStage] = useState<
    'entry' | 'lobby' | 'rooms' | 'buffaloBoard' | 'otherGame'
  >('entry');
  const [selectedCard, setSelectedCard] = useState<GameCardItem | null>(null);
  const [coins, setCoins] = useState(48);
  const [gems, setGems] = useState(1);
  const [copiedNotice, setCopiedNotice] = useState('');
  const [bonusTicks, setBonusTicks] = useState(0);
  const [tapStatus, setTapStatus] = useState('STAGE: lobby');

  const swipeStartRef = useRef<{ x: number; y: number; isSwiping: boolean }>({
    x: 0,
    y: 0,
    isSwiping: false,
  });
  const blockClickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSwipeBlockedRef = useRef(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const synthIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeChannelRef = useRef<string>('');
  const pendingConfigRef = useRef<{
    channelKey: string;
    config: {
      bgmUrl?: string;
      stepMs: number;
      wave: OscillatorType;
      notes: number[];
    };
  } | null>(null);

  const stopAllBgm = useCallback(() => {
    if (synthIntervalRef.current) {
      clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    if (htmlAudioRef.current) {
      htmlAudioRef.current.pause();
      htmlAudioRef.current.currentTime = 0;
      htmlAudioRef.current = null;
    }
    activeChannelRef.current = '';
  }, []);

  const playBgmChannel = useCallback(
    (
      channelKey: string,
      config: {
        bgmUrl?: string;
        stepMs: number;
        wave: OscillatorType;
        notes: number[];
      }
    ) => {
      pendingConfigRef.current = { channelKey, config };

      if (typeof window === 'undefined') return;

      if (config.bgmUrl) {
        if (
          activeChannelRef.current === channelKey &&
          htmlAudioRef.current &&
          !htmlAudioRef.current.paused
        ) {
          return;
        }

        stopAllBgm();
        activeChannelRef.current = channelKey;

        const audio = new Audio(config.bgmUrl);
        audio.loop = true;
        audio.volume = 0.5;
        htmlAudioRef.current = audio;

        audio.play().catch((err) => {
          console.warn('Audio play blocked or failed:', config.bgmUrl, err);
          if (htmlAudioRef.current === audio) {
            htmlAudioRef.current = null;
          }
          activeChannelRef.current = '';
        });
        return;
      }

      if (activeChannelRef.current === channelKey && synthIntervalRef.current) {
        return;
      }

      stopAllBgm();
      activeChannelRef.current = channelKey;

      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextClass();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      let noteIndex = 0;

      const triggerNote = () => {
        if (!audioCtxRef.current || audioCtxRef.current.state !== 'running') return;
        const now = audioCtxRef.current.currentTime;
        const freq = config.notes[noteIndex % config.notes.length];
        noteIndex += 1;

        const osc = audioCtxRef.current.createOscillator();
        const gain = audioCtxRef.current.createGain();
        osc.type = config.wave;
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + (config.stepMs / 1000) * 0.9);

        osc.connect(gain);
        gain.connect(audioCtxRef.current.destination);

        osc.start(now);
        osc.stop(now + (config.stepMs / 1000) * 0.92);
      };

      triggerNote();
      synthIntervalRef.current = setInterval(triggerNote, config.stepMs);
    },
    [stopAllBgm]
  );

  useEffect(() => {
    const unlockOnGesture = () => {
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      if (htmlAudioRef.current && htmlAudioRef.current.paused) {
        htmlAudioRef.current.play().catch(() => {});
      } else if (!activeChannelRef.current && pendingConfigRef.current) {
        const { channelKey, config } = pendingConfigRef.current;
        playBgmChannel(channelKey, config);
      }
    };

    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, [playBgmChannel]);

  useEffect(() => {
    const traceAnyTouch = (ev: TouchEvent | PointerEvent) => {
      const x =
        'touches' in ev && ev.touches[0]
          ? ev.touches[0].clientX
          : (ev as PointerEvent).clientX;
      const y =
        'touches' in ev && ev.touches[0]
          ? ev.touches[0].clientY
          : (ev as PointerEvent).clientY;
      if (typeof x !== 'number' || typeof y !== 'number') return;
      const el = document.elementFromPoint(x, y) as HTMLElement | null;
      const btn = el?.closest('button') as HTMLButtonElement | null;
      const label =
        btn?.getAttribute('aria-label') ||
        btn?.textContent?.trim() ||
        el?.tagName ||
        'NONE';
      setTapStatus(
        `HIT(${Math.round(x)},${Math.round(y)}): ${el?.tagName || '?'}/${label.slice(0, 18)}`
      );
    };

    window.addEventListener('touchstart', traceAnyTouch, { passive: true });
    return () => {
      window.removeEventListener('touchstart', traceAnyTouch);
    };
  }, []);

  useEffect(() => {
    if (stage === 'entry') {
      pendingConfigRef.current = null;
      stopAllBgm();
      return;
    }

    if (stage === 'lobby') {
      playBgmChannel('lobby-bgm', LOBBY_BGM_CONFIG);
      return;
    }

    if ((stage === 'buffaloBoard' || stage === 'otherGame') && selectedCard) {
      playBgmChannel(`game-${selectedCard.id}`, {
        bgmUrl: selectedCard.bgmUrl,
        stepMs: selectedCard.synthTheme.stepMs,
        wave: selectedCard.synthTheme.wave,
        notes: selectedCard.synthTheme.notes,
      });
    }
  }, [stage, selectedCard, playBgmChannel, stopAllBgm]);

  useEffect(() => {
    return () => {
      stopAllBgm();
      if (blockClickTimerRef.current) {
        clearTimeout(blockClickTimerRef.current);
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopAllBgm]);

  useEffect(() => {
    const storageKey = 'slot_bonus_month_key';
    const currentMonth = getCurrentMonthKey();

    try {
      const savedMonth = window.localStorage.getItem(storageKey);
      if (savedMonth !== currentMonth) {
        window.localStorage.setItem(storageKey, currentMonth);
        setBonusTicks(0);
      }
    } catch {
      // ignore storage errors
    }

    const interval = setInterval(() => {
      const activeMonth = getCurrentMonthKey();
      try {
        const storedMonth = window.localStorage.getItem(storageKey);
        if (storedMonth && storedMonth !== activeMonth) {
          window.localStorage.setItem(storageKey, activeMonth);
          setBonusTicks(0);
          return;
        }
      } catch {
        // ignore storage errors
      }
      setBonusTicks((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleCardListPointerDown = useCallback((e: React.PointerEvent | React.TouchEvent) => {
    const pt = 'touches' in e ? e.touches[0] : e;
    swipeStartRef.current = {
      x: pt?.clientX ?? 0,
      y: pt?.clientY ?? 0,
      isSwiping: false,
    };
  }, []);

  const handleCardListPointerMove = useCallback((e: React.PointerEvent | React.TouchEvent) => {
    const pt = 'touches' in e ? e.touches[0] : e;
    const dx = Math.abs((pt?.clientX ?? 0) - swipeStartRef.current.x);
    const dy = Math.abs((pt?.clientY ?? 0) - swipeStartRef.current.y);
    if (dx > 12 || dy > 12) {
      swipeStartRef.current.isSwiping = true;
      isSwipeBlockedRef.current = true;
      if (blockClickTimerRef.current) {
        clearTimeout(blockClickTimerRef.current);
      }
      blockClickTimerRef.current = setTimeout(() => {
        isSwipeBlockedRef.current = false;
        swipeStartRef.current.isSwiping = false;
      }, 220);
    }
  }, []);

  const goToLobby = useCallback(() => {
    setTapStatus('STAGE: lobby');
    setStage('lobby');
  }, []);

  const handlePasswordLogin = useCallback((password: string) => {
    if (!password.trim()) {
      throw new Error('စကားဝှက် မမှန်ပါ။');
    }
    setTapStatus('STAGE: lobby');
    setStage('lobby');
  }, []);

  const openBuffaloRoomsNow = useCallback(() => {
    setSelectedCard(GAME_CARDS_9[1]);
    setStage('rooms');
  }, []);

  const handleSelectCard = useCallback((card: GameCardItem) => {
    if (isSwipeBlockedRef.current || swipeStartRef.current.isSwiping) {
      swipeStartRef.current.isSwiping = false;
      return;
    }
    const nextStage = card.isBuffaloGame ? 'rooms' : 'otherGame';
    setSelectedCard(card);
    setStage(nextStage);
  }, []);

  const handleCopyWebsite = async () => {
    const urlToCopy =
      typeof window !== 'undefined' ? window.location.origin : 'https://slotluckymoney.com';
    try {
      await navigator.clipboard.writeText(urlToCopy);
    } catch {
      // ignore clipboard errors
    }
    setCopiedNotice('Link ကူးယူပြီးပါပြီ');
    setTimeout(() => setCopiedNotice(''), 1800);
  };

  if (stage === 'lobby') {
    return (
      <div
        className="relative min-h-[100dvh] w-full overflow-hidden flex flex-col justify-between select-none text-white"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, #5c1118 0%, #2d060b 55%, #160205 100%)',
        }}
      >
        <div
          style={{ position: 'relative', zIndex: 9999 }}
          className="bg-black/95 border-b border-amber-400/60 px-3 py-1.5 text-[11px] font-mono text-amber-200 flex items-center justify-between shrink-0"
        >
          <span>{tapStatus}</span>
          <button
            type="button"
            onClick={openBuffaloRoomsNow}
            style={{ touchAction: 'manipulation', position: 'relative', zIndex: 10000 }}
            className="px-3 py-1 rounded bg-emerald-600 text-white font-bold text-[11px]"
          >
            OPEN ROOMS
          </button>
        </div>

        <header className="min-h-[48px] py-1 px-2 sm:px-4 flex items-center justify-between gap-2 bg-gradient-to-b from-[#3b0b12] to-[#1e0408] border-b border-amber-500/50 z-20 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setStage('entry')}
              className="w-9 h-9 rounded-full bg-gradient-to-b from-amber-400 to-amber-700 border-2 border-amber-200 flex items-center justify-center shadow text-xs font-black text-stone-950 shrink-0"
              title="Back to Entry"
            >
              🦅
            </button>

            <span className="px-2 py-0.5 rounded bg-gradient-to-r from-cyan-500 to-teal-600 border border-cyan-200 text-[10px] font-black text-white shrink-0">
              VIP 1
            </span>

            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/65 border border-amber-500/60 min-w-[78px]">
              <span className="text-xs">🪙</span>
              <span className="text-xs sm:text-sm font-black text-amber-200">
                {coins}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setCoins((c) => c + 100)}
              className="px-3 sm:px-5 py-1 rounded-full bg-gradient-to-b from-lime-400 via-green-600 to-emerald-800 border-2 border-lime-200 text-xs sm:text-sm font-black text-white shadow active:scale-95 transition"
            >
              ဖြည့် ပါ
            </button>

            <button
              type="button"
              onClick={handleCopyWebsite}
              className="px-2.5 sm:px-4 py-1 rounded-full bg-gradient-to-b from-fuchsia-500 via-purple-700 to-indigo-900 border-2 border-fuchsia-200 text-[11px] sm:text-xs font-black text-white shadow active:scale-95 transition whitespace-nowrap"
            >
              တရားဝင်ဝပ်ဆိုဒ်ကိုကူးပါ
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/65 border border-amber-500/60">
              <span className="text-xs">🟨</span>
              <span className="text-xs sm:text-sm font-black text-amber-200">
                {gems}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setStage('entry')}
              title="Settings"
              className="w-8 h-8 rounded-full bg-gradient-to-b from-amber-300 to-amber-700 border border-amber-100 text-stone-950 font-black text-sm flex items-center justify-center shadow active:scale-95"
            >
              ⚙
            </button>
          </div>
        </header>

        {copiedNotice && (
          <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-1 rounded-full bg-black/85 border border-amber-300 text-xs font-bold text-amber-200 shadow-lg">
            {copiedNotice}
          </div>
        )}

        <main
          onPointerDown={handleCardListPointerDown}
          onPointerMove={handleCardListPointerMove}
          onTouchStart={handleCardListPointerDown}
          onTouchMove={handleCardListPointerMove}
          style={{
            touchAction: 'pan-x',
            WebkitOverflowScrolling: 'touch',
            scrollSnapType: 'x proximity',
          }}
          className="flex-1 min-h-0 flex items-center px-4 sm:px-6 py-2 overflow-x-auto overflow-y-hidden"
        >
          <div className="flex items-stretch gap-3.5 sm:gap-4 mx-auto min-w-max py-1 pr-2">
            {GAME_CARDS_9.map((card) => {
              const isGold = card.frameColor === 'gold';
              const liveTopBonus =
                card.baseBonusTop !== undefined
                  ? card.baseBonusTop + bonusTicks * (card.stepTop ?? 11)
                  : undefined;
              const liveBottomBonus =
                card.baseBonusBottom !== undefined
                  ? card.baseBonusBottom + bonusTicks * (card.stepBottom ?? 6)
                  : undefined;

              return (
                <div
                  key={card.id}
                  style={{ scrollSnapAlign: 'start' }}
                  className="flex flex-col items-stretch w-36 sm:w-44 md:w-48 h-[56vh] max-h-[320px] min-h-[190px] shrink-0"
                >
                  <button
                    type="button"
                    aria-label={card.title}
                    onClick={() => handleSelectCard(card)}
                    style={{
                      touchAction: 'pan-x',
                      WebkitTapHighlightColor: 'rgba(255, 213, 107, 0.35)',
                    }}
                    className={`relative w-full h-full rounded-xl overflow-hidden shadow-[0_8px_20px_rgba(0,0,0,0.75)] active:scale-95 transition flex flex-col justify-start p-2 ${
                      isGold
                        ? 'border-[3px] border-amber-400 bg-gradient-to-b from-sky-700 via-teal-800 to-amber-950'
                        : 'border-[3px] border-purple-400 bg-gradient-to-b from-indigo-900 via-purple-950 to-stone-950'
                    }`}
                  >
                    {card.imageUrl ? (
                      <img
                        src={card.imageUrl}
                        alt={card.title}
                        draggable={false}
                        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center opacity-25 pointer-events-none">
                        <span className="text-4xl">🎰</span>
                      </div>
                    )}

                    <div className="relative z-10 w-full flex flex-col items-center gap-1 pt-0.5 pointer-events-none">
                      {liveTopBonus !== undefined && (
                        <div className="w-[94%] py-0.5 px-2 rounded-md bg-gradient-to-b from-sky-900/95 via-cyan-950/95 to-slate-950/95 border border-amber-300/90 shadow-md text-center">
                          <span className="text-xs sm:text-sm font-black tracking-wider text-white tabular-nums drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]">
                            {liveTopBonus}
                          </span>
                        </div>
                      )}
                      {liveBottomBonus !== undefined && (
                        <div className="w-[88%] py-0.5 px-2 rounded-md bg-gradient-to-b from-cyan-900/95 via-teal-950/95 to-slate-950/95 border border-amber-400/80 shadow-md text-center">
                          <span className="text-[11px] sm:text-xs font-extrabold tracking-wider text-amber-100 tabular-nums drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]">
                            {liveBottomBonus}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </main>

        <footer className="min-h-[56px] py-1 px-2 sm:px-4 flex items-center justify-between gap-1.5 bg-gradient-to-t from-[#160205] via-[#2b060b] to-transparent z-20 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-3 text-center">
            <button
              type="button"
              onClick={() => setStage('entry')}
              className="flex flex-col items-center justify-center px-1 active:scale-95"
            >
              <span className="text-base leading-none">✉️</span>
              <span className="text-[9px] font-bold text-amber-200 leading-tight mt-0.5">
                ၂၄ နာရီဝန်ဆောင်မှု
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCoins((c) => c + 50)}
              className="flex flex-col items-center justify-center px-1 active:scale-95"
            >
              <span className="text-base leading-none">🏆</span>
              <span className="text-[9px] font-bold text-amber-200 leading-tight mt-0.5">
                ဘက်သေတ္တာ
              </span>
            </button>

            <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 border border-amber-500/50 text-xs font-black text-amber-200">
              <span>🪙</span>
              <span>0</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 text-center">
            <button
              type="button"
              onClick={() => setCoins((c) => Math.max(0, c - 10))}
              className="flex flex-col items-center justify-center active:scale-95"
            >
              <span className="text-base leading-none">💰</span>
              <span className="text-[9px] font-bold text-amber-200 leading-tight mt-0.5">
                ထုတ်ယူခြင်း
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyWebsite}
              className="flex flex-col items-center justify-center active:scale-95"
            >
              <span className="text-base leading-none">🐷</span>
              <span className="text-[9px] font-bold text-amber-200 leading-tight mt-0.5">
                အကောင့်ချည်နှောင်သည်
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCoins((c) => c + 20)}
              className="flex flex-col items-center justify-center active:scale-95"
            >
              <span className="text-base leading-none">👑</span>
              <span className="text-[9px] font-bold text-amber-200 leading-tight mt-0.5">
                အကျိုးခံစားခွင့်
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCoins((c) => c + 30)}
              className="flex flex-col items-center justify-center active:scale-95"
            >
              <span className="text-base leading-none">🎁</span>
              <span className="text-[9px] font-bold text-amber-200 leading-tight mt-0.5">
                လုပ်ဆောင်စဉ်တာဝန်
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCoins((c) => c + 100)}
            className="px-3.5 sm:px-5 py-1.5 rounded-full bg-gradient-to-b from-amber-300 via-amber-500 to-red-700 border-2 border-amber-100 text-xs sm:text-sm font-black text-white shadow-lg active:scale-95 transition shrink-0"
          >
            ဖြည့် ပါ
          </button>
        </footer>
      </div>
    );
  }

  if (stage === 'rooms') {
    return (
      <div
        className="min-h-[100dvh] w-full text-white p-4 flex flex-col justify-between"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, #5c1118 0%, #2d060b 60%, #160205 100%)',
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => setStage('lobby')}
            className="px-3 py-1.5 rounded-lg bg-stone-900 border border-amber-400/60 text-xs font-bold text-amber-200"
          >
            ← Lobby
          </button>
          <div className="text-sm font-black text-amber-300">
            AFRICAN BUFFALO — 10 ROOMS
          </div>
          <div className="text-xs font-bold text-amber-200">🪙 {coins}</div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 max-w-5xl w-full mx-auto my-auto">
          {BUFFALO_ROOMS_10.map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => setStage('buffaloBoard')}
              style={{ touchAction: 'manipulation' }}
              className="rounded-xl p-3 bg-gradient-to-b from-[#3b1506] to-[#140502] border border-amber-400/75 hover:border-yellow-300 flex flex-col items-center justify-center gap-1 shadow transition active:scale-95"
            >
              <span className="text-xs font-black text-amber-200">
                {room.name}
              </span>
              <span className="text-[10px] font-bold text-amber-400">
                DENOM {room.denomCode}
              </span>
              <span className="text-[10px] font-semibold text-emerald-300">
                BET ${room.betAmount.toLocaleString()}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (stage === 'otherGame') {
    return (
      <div className="min-h-[100dvh] w-full bg-[#120502] text-white p-4 flex flex-col items-center justify-center gap-4 text-center">
        <div className="text-lg font-black text-amber-300">
          {selectedCard?.title || 'GAME'}
        </div>
        <p className="text-xs sm:text-sm text-amber-100/80 max-w-md">
          ဤကတ်အတွက် သီးသန့် ဂိမ်းကုတ် ထည့်သွင်းရန် အဆင်သင့် ဖြစ်ပါသည်။
        </p>
        <button
          type="button"
          onClick={() => setStage('lobby')}
          className="px-4 py-2 rounded-lg bg-amber-500 text-stone-950 font-black text-xs"
        >
          Lobby သို့ ပြန်သွားမည်
        </button>
      </div>
    );
  }

  if (stage === 'buffaloBoard') {
    return <SlotGame onBack={() => setStage('rooms')} />;
  }

  return (
    <EntryScreen
      onPasswordLogin={handlePasswordLogin}
      onQuickEnter={goToLobby}
      onQuickLogin={goToLobby}
      onLoginSuccess={goToLobby}
      onSuccess={goToLobby}
    />
  );
}