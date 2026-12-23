'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';

interface EntryScreenProps {
  onPasswordLogin?: (password: string) => void | Promise<void>;
  onQuickLogin?: () => void | Promise<void>;
  onQuickEnter?: () => void | Promise<void>;
  onLoginSuccess?: (method?: 'password' | 'quick', password?: string) => void | Promise<void>;
  onSuccess?: (method: 'password' | 'quick', password?: string) => void | Promise<void>;
}

export const EntryScreen: React.FC<EntryScreenProps> = ({
  onPasswordLogin,
  onQuickLogin,
  onQuickEnter,
  onLoginSuccess,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'choice' | 'password'>('choice');
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  const pointerStartRef = useRef<{ x: number; y: number; moved: boolean }>({
    x: 0,
    y: 0,
    moved: false,
  });
  const suppressNextClickRef = useRef(false);

  const tryLandscapeLock = () => {
    // ဖုန်း browser မှာ lock မလုပ်ဘဲ state ချောချောမွေ့မွေ့ ပြောင်းအောင် ခဏပိတ်ထားသည်
  };

  useEffect(() => {
    const updateOrientation = () => {
      if (typeof window === 'undefined') return;
      setIsPortrait(window.innerHeight > window.innerWidth);
    };

    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);

    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, []);

  const handleSwipeStart = useCallback((e: React.PointerEvent | React.TouchEvent) => {
    const pt = 'touches' in e ? e.touches[0] : e;
    pointerStartRef.current = {
      x: pt?.clientX ?? 0,
      y: pt?.clientY ?? 0,
      moved: false,
    };
  }, []);

  const handleSwipeMove = useCallback((e: React.PointerEvent | React.TouchEvent) => {
    const pt = 'touches' in e ? e.touches[0] : e;
    const dx = Math.abs((pt?.clientX ?? 0) - pointerStartRef.current.x);
    const dy = Math.abs((pt?.clientY ?? 0) - pointerStartRef.current.y);
    if (dx > 16 || dy > dx) {
      pointerStartRef.current.moved = true;
      suppressNextClickRef.current = true;
      setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 250);
    }
  }, []);

  const createTapOnlyHandler = useCallback(
    <T extends (e: React.SyntheticEvent) => void>(actionFn: T) => {
      return (e: React.SyntheticEvent) => {
        if (suppressNextClickRef.current || pointerStartRef.current.moved) {
          pointerStartRef.current.moved = false;
          suppressNextClickRef.current = false;
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        actionFn(e);
      };
    },
    []
  );

  const triggerQuickEnter = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setStatusMessage('Lobby သို့ ဝင်နေပါသည်...');
    tryLandscapeLock();

    try {
      if (onQuickEnter) await onQuickEnter();
      if (onQuickLogin) await onQuickLogin();
      if (onLoginSuccess) await onLoginSuccess('quick');
      if (onSuccess) await onSuccess('quick');
    } catch (err) {
      setStatusMessage('Error: ' + String(err));
      setIsSubmitting(false);
    }
  };

  const triggerPasswordMode = () => {
    setStatusMessage('');
    tryLandscapeLock();
    setMode('password');
  };

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const trimmed = password.trim();
    if (!trimmed) {
      setStatusMessage('ကျေးဇူးပြု၍ စကားဝှက် ရိုက်ထည့်ပါ။');
      return;
    }

    setIsSubmitting(true);
    setStatusMessage('စကားဝှက်ဖြင့် ဝင်နေပါသည်...');
    tryLandscapeLock();

    try {
      if (onPasswordLogin) await onPasswordLogin(trimmed);
      if (onLoginSuccess) await onLoginSuccess('password', trimmed);
      if (onSuccess) await onSuccess('password', trimmed);
    } catch (err) {
      setStatusMessage('Error: ' + String(err));
      setIsSubmitting(false);
    }
  };

  return (
    <div
      translate="no"
      className="notranslate"
      onPointerDown={handleSwipeStart}
      onPointerMove={handleSwipeMove}
      onTouchStart={handleSwipeStart}
      onTouchMove={handleSwipeMove}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        overflowX: 'auto',
        overflowY: 'hidden',
        touchAction: 'pan-x',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '12px',
        boxSizing: 'border-box',
        background: 'linear-gradient(180deg, #3b1006 0%, #1d0803 60%, #120603 100%)',
        color: '#fff',
        pointerEvents: 'auto',
        zIndex: 9999,
      }}
    >
      <div
        style={{
          position: 'relative',
          zIndex: 10000,
          width: '100%',
          maxWidth: '420px',
          padding: '20px',
          borderRadius: '16px',
          background: 'rgba(28, 9, 4, 0.96)',
          border: '2px solid #f5b942',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.8)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          pointerEvents: 'auto',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '4px' }}>
          <div style={{ fontSize: '20px', fontWeight: 900, color: '#ffd56b' }}>
            ဝင်ရောက်ရန် ရွေးချယ်ပါ
          </div>
          <div style={{ fontSize: '12px', color: '#f3d59b', marginTop: '4px' }}>
            အလျားလိုက် မျက်နှာပြင်ဖြင့် အသုံးပြုရန် အကောင်းဆုံးဖြစ်ပါသည်
          </div>
        </div>

        {mode === 'choice' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={createTapOnlyHandler(triggerPasswordMode)}
              style={{
                width: '100%',
                minHeight: '48px',
                padding: '10px 16px',
                borderRadius: '12px',
                border: '2px solid #ffe082',
                background: 'linear-gradient(180deg, #ffca4b 0%, #c77706 100%)',
                color: '#2b1105',
                fontWeight: 900,
                fontSize: '15px',
                cursor: 'pointer',
                pointerEvents: 'auto',
                touchAction: 'pan-x',
                WebkitTapHighlightColor: 'rgba(255, 224, 130, 0.4)',
              }}
            >
              စကားဝှက်နဲ့ ဝင်ပါ
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={createTapOnlyHandler(triggerQuickEnter)}
              style={{
                width: '100%',
                minHeight: '48px',
                padding: '10px 16px',
                borderRadius: '12px',
                border: '2px solid #bbf7d0',
                background: 'linear-gradient(180deg, #34d399 0%, #15803d 100%)',
                color: '#fff',
                fontWeight: 900,
                fontSize: '15px',
                cursor: 'pointer',
                pointerEvents: 'auto',
                touchAction: 'pan-x',
                WebkitTapHighlightColor: 'rgba(187, 247, 208, 0.4)',
              }}
            >
              အမြန်ဝင်ပါ
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmitPassword}
            style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
          >
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="စကားဝှက် ရိုက်ထည့်ပါ"
              autoFocus
              style={{
                width: '100%',
                height: '44px',
                padding: '0 12px',
                borderRadius: '10px',
                border: '1.5px solid #f5b942',
                background: '#120502',
                color: '#fff',
                fontSize: '14px',
                boxSizing: 'border-box',
              }}
            />

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={createTapOnlyHandler(() => {
                  setMode('choice');
                  setStatusMessage('');
                })}
                style={{
                  flex: 1,
                  height: '42px',
                  borderRadius: '10px',
                  border: '1px solid #d99326',
                  background: '#3b1508',
                  color: '#ffe699',
                  fontWeight: 800,
                  cursor: 'pointer',
                  touchAction: 'pan-x',
                }}
              >
                နောက်သို့
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  flex: 2,
                  height: '42px',
                  borderRadius: '10px',
                  border: '2px solid #ffe082',
                  background: 'linear-gradient(180deg, #ffca4b 0%, #c77706 100%)',
                  color: '#2b1105',
                  fontWeight: 900,
                  cursor: 'pointer',
                  touchAction: 'pan-x',
                }}
              >
                အတည်ပြု ဝင်မည်
              </button>
            </div>
          </form>
        )}

        {statusMessage && (
          <div
            style={{
              textAlign: 'center',
              fontSize: '12px',
              fontWeight: 700,
              color: '#86efac',
              paddingTop: '2px',
            }}
          >
            {statusMessage}
          </div>
        )}
      </div>

      {isPortrait && (
        <div
          style={{
            position: 'fixed',
            top: '10px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10001,
            background: 'rgba(18, 6, 2, 0.92)',
            border: '1.5px solid #fbbf24',
            borderRadius: '999px',
            padding: '6px 14px',
            fontSize: '11px',
            fontWeight: 800,
            color: '#fde68a',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          ↻ ဖုန်းကို အလျားလိုက် လှည့်ကြည့်ပါ
        </div>
      )}
    </div>
  );
};

export default EntryScreen;