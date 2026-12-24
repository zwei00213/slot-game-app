'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';

interface EntryScreenProps {
  backgroundUrl?: string;
  viberUrl?: string;
  versionLabel?: string;
  onExit?: () => void | Promise<void>;
  onPasswordLogin?: (password: string, username?: string) => void | Promise<void>;
  onRegister?: (username: string, password: string) => void | Promise<void>;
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
  versionLabel = 'v1.0.102',
  onExit,
  onPasswordLogin,
  onRegister,
  onQuickLogin,
  onQuickEnter,
  onLoginSuccess,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'choice' | 'password' | 'register'>('choice');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberPassword, setRememberPassword] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pointerStartRef = useRef<{ x: number; y: number; moved: boolean }>({
    x: 0,
    y: 0,
    moved: false,
  });
  const suppressNextClickRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem('slot_entry_saved_creds');
      if (saved) {
        const parsed = JSON.parse(saved) as { username?: string; password?: string };
        if (parsed.username) setUsername(parsed.username);
        if (parsed.password) setPassword(parsed.password);
        setRememberPassword(true);
      }
    } catch {
      // ignore storage errors
    }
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

  const handleSubmitPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;

    const trimmedUser = username.trim();
    const trimmedPass = password.trim();
    if (!trimmedPass) {
      setStatusMessage('ကျေးဇူးပြု၍ အကောင့်စကားဝှက် ရိုက်ထည့်ပါ။');
      return;
    }

    if (typeof window !== 'undefined') {
      try {
        if (rememberPassword) {
          window.localStorage.setItem(
            'slot_entry_saved_creds',
            JSON.stringify({ username: trimmedUser, password: trimmedPass })
          );
        } else {
          window.localStorage.removeItem('slot_entry_saved_creds');
        }
      } catch {
        // ignore storage errors
      }
    }

    setIsSubmitting(true);
    setStatusMessage('ဂိမ်းထဲသို့ ဝင်နေပါသည်...');

    try {
      if (onPasswordLogin) await onPasswordLogin(trimmedPass, trimmedUser);
      if (onLoginSuccess) await onLoginSuccess('password', trimmedPass);
      if (onSuccess) await onSuccess('password', trimmedPass);
    } catch (err) {
      setStatusMessage('Error: ' + String(err));
      setIsSubmitting(false);
    }
  };

  const handleSubmitRegister = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;

    const trimmedUser = username.trim();
    const trimmedPass = password.trim();
    const trimmedConfirm = confirmPassword.trim();

    if (trimmedUser.length < 4 || trimmedUser.length > 12) {
      setStatusMessage('အကောင့်နာမည်သည် 4 မှ 12 ဂဏန်း/စာလုံး ဖြစ်ရပါမည်။');
      return;
    }
    if (trimmedPass.length < 8 || trimmedPass.length > 16) {
      setStatusMessage('စကားဝှက်သည် 8 မှ 16 ဂဏန်း/စာလုံး ဖြစ်ရပါမည်။');
      return;
    }
    if (trimmedPass !== trimmedConfirm) {
      setStatusMessage('စကားဝှက် နှစ်ခု မတူညီပါ။');
      return;
    }

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          'slot_entry_saved_creds',
          JSON.stringify({ username: trimmedUser, password: trimmedPass })
        );
      } catch {
        // ignore storage errors
      }
    }

    setIsSubmitting(true);
    setStatusMessage('အကောင့်မှတ်ပုံတင်နေပါသည်...');

    try {
      if (onRegister) {
        await onRegister(trimmedUser, trimmedPass);
      } else if (onPasswordLogin) {
        await onPasswordLogin(trimmedPass, trimmedUser);
      }
      if (onLoginSuccess) await onLoginSuccess('password', trimmedPass);
      if (onSuccess) await onSuccess('password', trimmedPass);
    } catch (err) {
      setStatusMessage('Error: ' + String(err));
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mode !== 'choice' && !isSubmitting) {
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
            width: '56px',
            height: '56px',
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
            width: '56px',
            height: '56px',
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

      {/* Choice Mode: အရွယ်အစားသေးပြီး အနီရောင်လိုင်းနဲ့ ညှိထားသော ခလုတ်နှစ်ခု */}
      {mode === 'choice' ? (
        <div
          style={{
            position: 'fixed',
            top: '77%',
            left: '53.5%',
            transform: 'translate(-50%, -50%)',
            width: 'min(340px, 38vw)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            zIndex: 10002,
          }}
        >
          <button
            type="button"
            disabled={isSubmitting}
            onClick={createTapOnlyHandler(() => {
              setStatusMessage('');
              setMode('password');
            })}
            style={{
              position: 'relative',
              width: '100%',
              height: '44px',
              padding: '0 14px 0 54px',
              borderRadius: '6px',
              border: '2px solid #f6b36b',
              background: 'linear-gradient(180deg, #f35327 0%, #c63712 52%, #8b1e07 100%)',
              boxShadow: '0 4px 0 #4d0d02, 0 8px 16px rgba(0, 0, 0, 0.55)',
              color: '#fff6e8',
              fontWeight: 700,
              fontSize: '15px',
              letterSpacing: '0.2px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: '44px',
                borderRadius: '4px 0 0 4px',
                borderRight: '2px solid #f6b36b',
                background: 'linear-gradient(180deg, #f69d22 0%, #c76908 100%)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff4d6',
              }}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z" />
              </svg>
            </span>
            <span>စကားဝှက်ဖြင့် Login</span>
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={createTapOnlyHandler(triggerQuickEnter)}
            style={{
              width: '60%',
              height: '38px',
              padding: '0 12px',
              borderRadius: '6px',
              border: '1.5px solid #e79d9d',
              background: 'linear-gradient(180deg, #a61b39 0%, #730d24 55%, #4d0515 100%)',
              boxShadow: '0 3px 0 #33020c, 0 6px 12px rgba(0, 0, 0, 0.5)',
              color: '#ffe8ec',
              fontWeight: 700,
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            အမြန်ဝင်ပါ။
          </button>

          {statusMessage && (
            <div
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                background: 'rgba(0, 0, 0, 0.75)',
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
      ) : mode === 'password' ? (
        /* Password Login Modal */
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '12px',
            zIndex: 10003,
          }}
        >
          <form
            onSubmit={handleSubmitPassword}
            style={{
              position: 'relative',
              width: 'min(580px, calc(100vw - 130px))',
              paddingTop: '42px',
              pointerEvents: 'auto',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '28px',
                left: '-14px',
                right: '-14px',
                height: '18px',
                borderRadius: '999px',
                background: 'linear-gradient(180deg, #16a34a 0%, #065f46 100%)',
                border: '2px solid #facc15',
                boxShadow: '0 4px 10px rgba(0, 0, 0, 0.55)',
                zIndex: 2,
              }}
            />

            <div
              style={{
                position: 'absolute',
                top: '-6px',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 3,
                fontSize: '30px',
                fontWeight: 900,
                color: '#fde047',
                textShadow: '0 3px 0 #7f1d1d, 0 0 14px rgba(0,0,0,0.9)',
                whiteSpace: 'nowrap',
              }}
            >
              ဝင်ရောက်သည်
            </div>

            <button
              type="button"
              aria-label="Close login modal"
              disabled={isSubmitting}
              onClick={createTapOnlyHandler(() => {
                setMode('choice');
                setStatusMessage('');
              })}
              style={{
                position: 'absolute',
                top: '6px',
                right: '-18px',
                width: '48px',
                height: '48px',
                borderRadius: '999px',
                border: '3px solid #facc15',
                background: 'radial-gradient(circle at 35% 30%, #ff5a36 0%, #b91c1c 100%)',
                boxShadow: '0 5px 12px rgba(0, 0, 0, 0.65)',
                color: '#fff',
                fontSize: '24px',
                fontWeight: 900,
                lineHeight: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                zIndex: 4,
              }}
            >
              ×
            </button>

            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #991b1b 0%, #6b0f0f 100%)',
                border: '3px solid #eab308',
                borderRadius: '8px',
                padding: '22px 20px 28px',
                boxShadow: '0 14px 32px rgba(0, 0, 0, 0.8)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '130px 1fr',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <label
                  style={{
                    fontSize: '15px',
                    fontWeight: 800,
                    color: '#fef3c7',
                    textAlign: 'left',
                  }}
                >
                  အကောင့်နာမည်
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="4 မှ 12 ဂဏန်းများ"
                  style={{
                    height: '40px',
                    padding: '0 12px',
                    borderRadius: '4px',
                    border: '1.5px solid #b45309',
                    background: '#3a0909',
                    color: '#fff',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '130px 1fr',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <label
                  style={{
                    fontSize: '15px',
                    fontWeight: 800,
                    color: '#fef3c7',
                    textAlign: 'left',
                  }}
                >
                  အကောင့်စကားဝှက်
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8 မှ 16 ဂဏန်းများ"
                  autoFocus
                  style={{
                    height: '40px',
                    padding: '0 12px',
                    borderRadius: '4px',
                    border: '1.5px solid #b45309',
                    background: '#3a0909',
                    color: '#fff',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  marginTop: '4px',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  onClick={() => setRememberPassword((v) => !v)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'transparent',
                    border: 'none',
                    color: '#fef08a',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '4px',
                      border: '1.5px solid #e0f2fe',
                      background: rememberPassword
                        ? 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)'
                        : '#2b0a0a',
                      color: '#fff',
                      fontWeight: 900,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {rememberPassword ? '✓' : ''}
                  </span>
                  <span>စကားဝှက်ကိုမှတ်ထားပါ။</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setStatusMessage('စကားဝှက်ပြန်ရရန် Viber ဝန်ဆောင်မှုကို ဆက်သွယ်ပါ။')
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'transparent',
                    border: 'none',
                    color: '#fef08a',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '4px',
                      border: '1.5px solid #dcfce7',
                      background: 'linear-gradient(180deg, #4ade80 0%, #15803d 100%)',
                      color: '#fff',
                      fontWeight: 900,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    ?
                  </span>
                  <span>စကားဝှက်မေ့နေသည်</span>
                </button>
              </div>

              {statusMessage && (
                <div
                  style={{
                    padding: '4px 10px',
                    borderRadius: '5px',
                    background: 'rgba(0, 0, 0, 0.45)',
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

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '22px',
                marginTop: '-16px',
                position: 'relative',
                zIndex: 4,
              }}
            >
              <button
                type="button"
                disabled={isSubmitting}
                onClick={createTapOnlyHandler(() => {
                  setStatusMessage('');
                  setConfirmPassword('');
                  setMode('register');
                })}
                style={{
                  minWidth: '175px',
                  height: '44px',
                  padding: '0 16px',
                  borderRadius: '999px',
                  border: '2px solid #fef08a',
                  background: 'linear-gradient(180deg, #fde047 0%, #ca8a04 100%)',
                  boxShadow: '0 4px 10px rgba(0, 0, 0, 0.6)',
                  color: '#7f1d1d',
                  fontSize: '14px',
                  fontWeight: 900,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                အကောင့်မှတ်ပုံတင်ပါ။
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  minWidth: '175px',
                  height: '44px',
                  padding: '0 16px',
                  borderRadius: '999px',
                  border: '2px solid #bbf7d0',
                  background: 'linear-gradient(180deg, #4ade80 0%, #15803d 100%)',
                  boxShadow: '0 4px 10px rgba(0, 0, 0, 0.6)',
                  color: '#fff',
                  fontSize: '15px',
                  fontWeight: 900,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                ဂိမ်းထဲသို့ဝင်ပါ။
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Register Modal */
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.42)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '12px',
            zIndex: 10003,
          }}
        >
          <form
            onSubmit={handleSubmitRegister}
            style={{
              position: 'relative',
              width: 'min(580px, calc(100vw - 130px))',
              paddingTop: '42px',
              pointerEvents: 'auto',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '28px',
                left: '-14px',
                right: '-14px',
                height: '18px',
                borderRadius: '999px',
                background: 'linear-gradient(180deg, #16a34a 0%, #065f46 100%)',
                border: '2px solid #facc15',
                boxShadow: '0 4px 10px rgba(0, 0, 0, 0.55)',
                zIndex: 2,
              }}
            />

            <div
              style={{
                position: 'absolute',
                top: '-6px',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 3,
                fontSize: '28px',
                fontWeight: 900,
                color: '#fde047',
                textShadow: '0 3px 0 #7f1d1d, 0 0 14px rgba(0,0,0,0.9)',
                whiteSpace: 'nowrap',
              }}
            >
              အကောင့်မှတ်ပုံတင်သည်
            </div>

            <button
              type="button"
              aria-label="Close register modal"
              disabled={isSubmitting}
              onClick={createTapOnlyHandler(() => {
                setMode('password');
                setStatusMessage('');
              })}
              style={{
                position: 'absolute',
                top: '6px',
                right: '-18px',
                width: '48px',
                height: '48px',
                borderRadius: '999px',
                border: '3px solid #facc15',
                background: 'radial-gradient(circle at 35% 30%, #ff5a36 0%, #b91c1c 100%)',
                boxShadow: '0 5px 12px rgba(0, 0, 0, 0.65)',
                color: '#fff',
                fontSize: '24px',
                fontWeight: 900,
                lineHeight: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                zIndex: 4,
              }}
            >
              ×
            </button>

            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #991b1b 0%, #6b0f0f 100%)',
                border: '3px solid #eab308',
                borderRadius: '8px',
                padding: '22px 20px 28px',
                boxShadow: '0 14px 32px rgba(0, 0, 0, 0.8)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '130px 1fr',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <label
                  style={{
                    fontSize: '15px',
                    fontWeight: 800,
                    color: '#fef3c7',
                    textAlign: 'left',
                  }}
                >
                  အကောင့်နာမည်
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="4 မှ 12 ဂဏန်းများ"
                  autoFocus
                  style={{
                    height: '38px',
                    padding: '0 12px',
                    borderRadius: '4px',
                    border: '1.5px solid #b45309',
                    background: '#3a0909',
                    color: '#fff',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '130px 1fr',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <label
                  style={{
                    fontSize: '15px',
                    fontWeight: 800,
                    color: '#fef3c7',
                    textAlign: 'left',
                  }}
                >
                  အကောင့်စကားဝှက်
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8 မှ 16 ဂဏန်းများ"
                  style={{
                    height: '38px',
                    padding: '0 12px',
                    borderRadius: '4px',
                    border: '1.5px solid #b45309',
                    background: '#3a0909',
                    color: '#fff',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '130px 1fr',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <label
                  style={{
                    fontSize: '15px',
                    fontWeight: 800,
                    color: '#fef3c7',
                    textAlign: 'left',
                  }}
                >
                  စကားဝှက်အတည်ပြု
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="စကားဝှက် ထပ်မံရိုက်ထည့်ပါ"
                  style={{
                    height: '38px',
                    padding: '0 12px',
                    borderRadius: '4px',
                    border: '1.5px solid #b45309',
                    background: '#3a0909',
                    color: '#fff',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {statusMessage && (
                <div
                  style={{
                    padding: '4px 10px',
                    borderRadius: '5px',
                    background: 'rgba(0, 0, 0, 0.45)',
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

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '22px',
                marginTop: '-16px',
                position: 'relative',
                zIndex: 4,
              }}
            >
              <button
                type="button"
                disabled={isSubmitting}
                onClick={createTapOnlyHandler(() => {
                  setStatusMessage('');
                  setMode('password');
                })}
                style={{
                  minWidth: '175px',
                  height: '44px',
                  padding: '0 16px',
                  borderRadius: '999px',
                  border: '2px solid #fef08a',
                  background: 'linear-gradient(180deg, #fde047 0%, #ca8a04 100%)',
                  boxShadow: '0 4px 10px rgba(0, 0, 0, 0.6)',
                  color: '#7f1d1d',
                  fontSize: '14px',
                  fontWeight: 900,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                Login သို့ပြန်သွားမည်
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  minWidth: '175px',
                  height: '44px',
                  padding: '0 16px',
                  borderRadius: '999px',
                  border: '2px solid #bbf7d0',
                  background: 'linear-gradient(180deg, #4ade80 0%, #15803d 100%)',
                  boxShadow: '0 4px 10px rgba(0, 0, 0, 0.6)',
                  color: '#fff',
                  fontSize: '15px',
                  fontWeight: 900,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                မှတ်ပုံတင်ပြီး ဝင်မည်
              </button>
            </div>
          </form>
        </div>
      )}

      {/* အောက်ခြေဘယ်ဘက်: Version label */}
      <div
        style={{
          position: 'fixed',
          left: 'max(18px, env(safe-area-inset-left))',
          bottom: 'max(12px, env(safe-area-inset-bottom))',
          zIndex: 10004,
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