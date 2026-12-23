// src/soundEngine.js
export function createSlotSoundEngine(isMutedRef) {
  let ctx = null;
  let bgmTimer = null;
  let step = 0;
  let bgmAudio = null;

  function ensureCtx() {
    if (isMutedRef?.current || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    return ensureCtx();
  }

  function ensureBgmAudio() {
    if (typeof window === 'undefined') return null;
    if (!bgmAudio) {
      bgmAudio = new Audio('/sounds/bgm.mp3');
      bgmAudio.loop = true;
      bgmAudio.volume = 0.35;
    }
    return bgmAudio;
  }

  function tone(freq, duration, type = 'triangle', gainPeak = 0.08, delay = 0, endFreq = null) {
    const audio = ensureCtx();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function drumHit(freq = 95, duration = 0.14, gainPeak = 0.09, delay = 0) {
    tone(freq, duration, 'sine', gainPeak, delay, freq * 0.42);
  }

  function startSynthBgmFallback() {
    if (bgmTimer) return;
    const bassSeq = [110, 0, 146.83, 130.81, 110, 0, 164.81, 146.83];
    const marimbaSeq = [587.33, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 523.25];

    bgmTimer = setInterval(() => {
      if (isMutedRef?.current) return;
      const idx = step % 8;

      if (idx === 0 || idx === 4) {
        drumHit(105, 0.16, 0.075, 0);
      } else if (idx === 2 || idx === 6) {
        drumHit(135, 0.11, 0.045, 0);
      }

      if (bassSeq[idx] > 0) {
        tone(bassSeq[idx], 0.2, 'triangle', 0.045, 0.02);
      }

      tone(marimbaSeq[idx], 0.13, 'sine', 0.036, idx % 2 === 0 ? 0 : 0.05);

      step++;
    }, 240);
  }

  function startBgm() {
    if (isMutedRef?.current) return;
    ensureCtx();

    const audioEl = ensureBgmAudio();
    if (audioEl) {
      audioEl
        .play()
        .then(() => {
          if (bgmTimer) {
            clearInterval(bgmTimer);
            bgmTimer = null;
          }
        })
        .catch(() => {
          startSynthBgmFallback();
        });
      return;
    }

    startSynthBgmFallback();
  }

  function stopBgm() {
    if (bgmAudio) {
      bgmAudio.pause();
      bgmAudio.currentTime = 0;
    }
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function playBuffaloRoar() {
    const audio = ensureCtx();
    if (!audio) return;

    const now = audio.currentTime;

    const osc1 = audio.createOscillator();
    const osc2 = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(84, now);
    osc1.frequency.linearRampToValueAtTime(112, now + 0.16);
    osc1.frequency.exponentialRampToValueAtTime(58, now + 0.85);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(126, now);
    osc2.frequency.linearRampToValueAtTime(158, now + 0.18);
    osc2.frequency.exponentialRampToValueAtTime(76, now + 0.82);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(640, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.86);
    filter.Q.value = 5;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.19, now + 0.08);
    gain.gain.setValueAtTime(0.16, now + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.9);
    osc2.stop(now + 0.9);
  }

  function playSpinStart() {
    startBgm();
    tone(290, 0.11, 'triangle', 0.08, 0, 580);
    tone(440, 0.12, 'sine', 0.075, 0.05, 784);
    tone(659.25, 0.14, 'triangle', 0.07, 0.1, 1046.5);
  }

  function playReelStop(index = 0) {
    tone(165 + index * 24, 0.085, 'sine', 0.1, 0, 75);
    tone(420 + index * 60, 0.04, 'triangle', 0.04, 0.01);
  }

  function playCountTick(progress = 0) {
    const pitch = 520 + progress * 480;
    tone(pitch, 0.055, 'triangle', 0.055, 0, pitch * 1.08);
  }

  function playWin(tier = 'BIG WIN', hasBuffalo = false) {
    startBgm();
    if (hasBuffalo) {
      playBuffaloRoar();
    }

    const baseDelay = hasBuffalo ? 0.22 : 0;
    const notes =
      tier === 'MEGA WIN'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : tier === 'SUPER WIN'
        ? [440, 554.37, 659.25, 880, 1108.73]
        : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((n, idx) => {
      tone(n, 0.24, 'triangle', 0.095, baseDelay + idx * 0.085);
      tone(n * 1.5, 0.16, 'sine', 0.04, baseDelay + idx * 0.085 + 0.03);
    });
  }

  function playFreeGamesFanfare() {
    startBgm();
    const fanfare = [392.0, 523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((n, idx) => {
      tone(n, 0.22, 'triangle', 0.1, idx * 0.09);
    });
  }

  function playTap(pitch = 480) {
    startBgm();
    tone(pitch, 0.06, 'triangle', 0.065, 0, pitch * 1.15);
  }

  return {
    unlock,
    startBgm,
    stopBgm,
    playBuffaloRoar,
    playSpinStart,
    playReelStop,
    playCountTick,
    playWin,
    playFreeGamesFanfare,
    playTap,
  };
}