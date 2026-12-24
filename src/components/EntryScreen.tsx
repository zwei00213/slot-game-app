'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';

interface EntryScreenProps {
  backgroundUrl?: string;
  viberUrl?: string;
  versionLabel?: string;
  onExit?: () => void | Promise<void>;
  onPasswordLogin?: (password: string) => void | Promise<void>;
  onQuickLogin?: () => void | Promise<void>;
  onQuickEnter?: () => void | Promise<void>;
  onLoginSuccess?: (method?: 'password' | 'quick', password?: string) => void | Promise<void>;
  onSuccess?: (method: 'password' | 'quick', password?: string) => void | Promise<void>;
}

const DEFAULT_BG_URL =
  'https://res.cloudinary.com/givz3ouw/image/upload/f_auto,q_auto/Gemini_Generated_Image';
const DEFAULT_VIBER_URL = 'https://invite.viber.com/';

export const EntryScreen: React.FC<EntryScreenProps> = ({
  backgroundUrl = DEFAULT_BG_URL,
  viberUrl = DEFAULT_VIBER_URL,
  versionLabel = 'v1.0.101',
  onExit,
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

  const pointerStartRef = useRef<{ x: number; y: number; moved: boolean }>({
    x: 0,
    y: 0,
    moved: false,
  });
  const suppressNextClickRef = useRef(false);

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

  const handleExitClick = async () => {
    if (onExit) {
      await onExit();
      return;
    }
    if (typeof window !== 'undefined') {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.close();
      }
    }
  };

  const handleViberClick = () => {
    if (typeof window === 'undefined') return;
    window.open(viberUrl, '_blank', 'noopener,noreferrer');
  };

  const triggerQuickEnter = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setStatusMessage('Lobby သို့ ဝင်နေပါသည်...');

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

    try {
      if (onPasswordLogin) await onPasswordLogin(trimmed);
      if (onLoginSuccess) await onLoginSuccess('password', trimmed);
      if (onSuccess) await onSuccess('password', trimmed);
    } catch (err) {
      setStatusMessage('Error: ' + String(err));
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mode === 'password' && !isSubmitting) {
        setMode('choice');
        setStatusMessage('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, isSubmitting]);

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
        overflow: 'hidden',
        zIndex: 9999,
        backgroundColor: '#092433',
        backgroundImage: `url("${backgroundUrl}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        color: '#fff',
        userSelect: 'none',
      }}
    >
      {/* ဘယ်ဘက်အပေါ်ထောင့်: Exit & Viber ခလုတ်များ */}
      <div
        style={{
          position: 'fixed',
          top: 'max(14px, env(safe-area-inset-top))',
          left: 'max(16px, env(safe-area-inset-left))',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          zIndex: 10002,
        }}
      >
        <button
          type="button"
          aria-label="Exit"
          disabled={isSubmitting}
          onClick={createTapOnlyHandler(handleExitClick)}
          style={{
            width: '54px',
            height: '54px',
            borderRadius: '14px',
            border: '2.5px solid #ffd1f0',
            background: 'linear-gradient(180deg, #ff4dc4 0%, #c80e85 100%)',
            boxShadow: '0 5px 0 #700449, 0 10px 18px rgba(0, 0, 0, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <path
              d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8"
              stroke="#fff"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M19 12H9m0 0 3.5-3.5M9 12l3.5 3.5"
              stroke="#fff"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Viber"
          onClick={createTapOnlyHandler(handleViberClick)}
          style={{
            width: '54px',
            height: '54px',
            borderRadius: '14px',
            border: '2.5px solid #e9d5ff',
            background: 'linear-gradient(180deg, #8b5cf6 0%, #5b21b6 100%)',
            boxShadow: '0 5px 0 #31106b, 0 10px 18px rgba(0, 0, 0, 0.45)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1px',
            cursor: 'pointer',
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M16.5 13.8c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.5-1.6-.9-.8-1.5-1.9-1.7-2.2-.2-.3 0-.5.1-.6.1-.1.3-.3.4-.5.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.2-.7-1.7-1-2.3-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.3 5.2 4.5.7.3 1.3.5 1.8.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.1-.3-.2-.6-.4Z"
              fill="#fff"
            />
          </svg>
          <span style={{ fontSize: '9px', fontWeight: 800, color: '#fff', lineHeight: 1 }}>
            Viber
          </span>
        </button>
      </div>

      {/* ဘယ်ညာအလယ် + GIVEAWAY အောက်ပိုင်း: Login / အမြန်ဝင်ပါ ခလုတ်များ */}
      <div
        style={{
          position: 'fixed',
          top: '70%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 'min(360px, calc(100vw - 140px))',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          zIndex: 10002,
        }}
      >
        {mode === 'choice' ? (
          <>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={createTapOnlyHandler(() => {
                setStatusMessage('');
                setMode('password');
              })}
              style={{
                width: '100%',
                minHeight: '48px',
                padding: '8px 16px',
                borderRadius: '8px',
                border: '2px solid #ffd27d',
                background: 'linear-gradient(180deg, #ff512f 0%, #c81d11 100%)',
                boxShadow: '0 5px 0 #6e0c06, 0 10px 20px rgba(0, 0, 0, 0.5)',
                color: '#fff7e6',
                fontWeight: 900,
                fontSize: '17px',
                letterSpacing: '0.4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '3px 6px',
                  borderRadius: '5px',
                  background: '#f59e0b',
                  border: '1px solid #fef08a',
                  color: '#3b1103',
                  flexShrink: 0,
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z" />
                </svg>
              </span>
              <span style={{ textAlign: 'center' }}>စကားဝှက်ဖြင့် Login</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={createTapOnlyHandler(triggerQuickEnter)}
              style={{
                width: '78%',
                minHeight: '40px',
                padding: '6px 14px',
                borderRadius: '7px',
                border: '1.5px solid #f3a6a6',
                background: 'linear-gradient(180deg, #b91c3c 0%, #730d24 100%)',
                boxShadow: '0 4px 0 #420412, 0 8px 16px rgba(0, 0, 0, 0.45)',
                color: '#ffe4e6',
                fontWeight: 800,
                fontSize: '14px',
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              အမြန်ဝင်ပါ။
            </button>
          </>
        ) : (
          <form
            onSubmit={handleSubmitPassword}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '10px',
              background: 'rgba(20, 7, 4, 0.92)',
              border: '1.5px solid #fbbf24',
              boxShadow: '0 10px 24px rgba(0, 0, 0, 0.65)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="စကားဝှက် ရိုက်ထည့်ပါ"
              autoFocus
              style={{
                width: '100%',
                height: '42px',
                padding: '0 12px',
                borderRadius: '7px',
                border: '1px solid #f59e0b',
                background: '#120502',
                color: '#fff',
                fontSize: '14px',
                textAlign: 'center',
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
                  height: '38px',
                  borderRadius: '7px',
                  border: '1px solid #d97706',
                  background: '#3b1508',
                  color: '#fde68a',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                နောက်သို့
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  flex: 2,
                  height: '38px',
                  borderRadius: '7px',
                  border: '1.5px solid #fde68a',
                  background: 'linear-gradient(180deg, #ff512f 0%, #c81d11 100%)',
                  color: '#fff',
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                Login
              </button>
            </div>
          </form>
        )}

        {statusMessage && (
          <div
            style={{
              padding: '4px 10px',
              borderRadius: '6px',
              background: 'rgba(0, 0, 0, 0.72)',
              color: '#86efac',
              fontSize: '12px',
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            {statusMessage}
          </div>
        )}
      </div>

      {/* အောက်ခြေဘယ်ဘက်: Version label */}
      <div
        style={{
          position: 'fixed',
          left: 'max(18px, env(safe-area-inset-left))',
          bottom: 'max(12px, env(safe-area-inset-bottom))',
          zIndex: 10002,
          fontSize: '13px',
          fontWeight: 800,
          color: '#f8fafc',
          textShadow: '0 2px 4px rgba(0, 0, 0, 0.85)',
          pointerEvents: 'none',
        }}
      >
        {versionLabel}
      </div>
    </div>
  );
};

export default EntryScreen;