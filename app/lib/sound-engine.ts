class SmoothSlotSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(val: boolean) {
    this.enabled = val;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    delaySec = 0,
    peakGain = 0.08
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // ignore audio error
    }
  }

  tap() {
    this.playTone(460, 0.055, 'sine', 0, 0.06);
  }

  spinStart() {
    this.playTone(480, 0.07, 'triangle', 0, 0.08);
    this.playTone(620, 0.07, 'triangle', 0.06, 0.08);
    this.playTone(780, 0.09, 'sine', 0.12, 0.08);
  }

  reelStop(colIndex: number) {
    const baseFreq = 320 + colIndex * 45;
    this.playTone(baseFreq, 0.065, 'triangle', 0, 0.075);
  }

  win() {
    this.playTone(587.33, 0.13, 'triangle', 0, 0.1);
    this.playTone(783.99, 0.13, 'triangle', 0.1, 0.1);
    this.playTone(1046.5, 0.24, 'sine', 0.2, 0.12);
  }
}

export const slotSound = new SmoothSlotSoundEngine();