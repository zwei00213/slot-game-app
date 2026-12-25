'use client';

import React, { useCallback, useEffect, useRef } from 'react';

interface IframeGameWrapperProps {
  src: string;
  title: string;
  coins: number;
  betAmount: number;
  onCoinsChange: React.Dispatch<React.SetStateAction<number>>;
  onBetChange?: (nextBet: number) => void;
  onBackToLobby?: () => void;
}

const SYMBOLS = ['👑', '⏳', '💍', '🏆', '⚡', '🔷', '♦️'];

export const IframeGameWrapper: React.FC<IframeGameWrapperProps> = ({
  src,
  title,
  coins,
  betAmount,
  onCoinsChange,
  onBetChange,
  onBackToLobby,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const coinsRef = useRef<number>(coins);
  const betRef = useRef<number>(betAmount || 50);

  coinsRef.current = coins;
  betRef.current = betAmount || 50;

  const postToGame = useCallback((payload: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage(payload, window.location.origin);
  }, []);

  useEffect(() => {
    postToGame({ type: 'INIT_STATE', coins: coinsRef.current, bet: betRef.current });
  }, [coins, betAmount, postToGame]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'GAME_READY') {
        postToGame({ type: 'INIT_STATE', coins: coinsRef.current, bet: betRef.current });
        return;
      }
      if (data.type === 'BET_CHANGE') {
        const nextBet = Math.max(10, Number(data.bet ?? betRef.current));
        betRef.current = nextBet;
        onBetChange?.(nextBet);
        return;
      }
      if (data.type === 'SPIN_REQUEST') {
        const spinId = String(data.spinId ?? '');
        const bet = Math.max(1, Number(data.bet ?? betRef.current));
        const currentCoins = coinsRef.current;
        if (currentCoins < bet) {
          postToGame({ type: 'SPIN_ERROR', spinId, reason: 'လက်ကျန်ငွေ မလုံလောက်ပါ' });
          return;
        }
        const grid = Array.from(
          { length: 30 },
          () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]
        );
        const scatterCount = grid.filter((s) => s === '⚡').length;
        const win = scatterCount >= 4 ? bet * 5 : Math.random() < 0.25 ? bet * 2 : 0;
        const nextCoins = currentCoins - bet + win;
        coinsRef.current = nextCoins;
        onCoinsChange(nextCoins);
        postToGame({ type: 'SPIN_RESULT', spinId, grid, win, coins: nextCoins });
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onBetChange, onCoinsChange, postToGame]);

  return (
    <div className="w-full h-[100dvh] flex flex-col bg-[#12031f] text-white overflow-hidden">
      <header className="h-12 px-4 flex items-center justify-between border-b border-amber-400/60 bg-black/50 shrink-0">
        <div className="flex items-center gap-3">
          {onBackToLobby && (
            <button
              type="button"
              onClick={onBackToLobby}
              className="px-3 py-1 rounded bg-amber-400 text-stone-950 font-black text-xs active:scale-95"
            >
              Lobby
            </button>
          )}
          <span className="font-bold text-sm text-amber-200">{title}</span>
        </div>
        <div className="text-xs font-black text-amber-300 tabular-nums">
          BALANCE: ${coins.toLocaleString()}
        </div>
      </header>
      <iframe
        ref={iframeRef}
        src={src}
        title={title}
        sandbox="allow-scripts allow-same-origin"
        className="flex-1 w-full border-0"
      />
    </div>
  );
};

export default IframeGameWrapper;