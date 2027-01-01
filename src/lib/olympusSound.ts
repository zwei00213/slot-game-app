export type OlympusSoundKey = 'spin' | 'tumble' | 'win' | 'scatter' | 'multiplier';

const PRIMARY_URLS: Record<OlympusSoundKey, string> = {
  spin: '/games/demo-cascade/audio/olympus_0.ogg',
  tumble: '/games/demo-cascade/audio/olympus_0.ogg',
  multiplier: '/games/demo-cascade/audio/olympus_1.ogg',
  win: '/games/demo-cascade/audio/olympus_2.ogg',
  scatter: '/games/demo-cascade/audio/olympus_2.ogg',
};

const FALLBACK_URLS: Record<OlympusSoundKey, string> = {
  spin: '/sounds/spin.mp3',
  tumble: '/sounds/reel-drop.mp3',
  multiplier: '/sounds/scatter.mp3',
  win: '/sounds/win.mp3',
  scatter: '/sounds/scatter-win.mp3',
};

class OlympusSoundManager {
  private cache: Partial<Record<OlympusSoundKey, HTMLAudioElement>> = {};
  public muted = false;

  private createAudio(key: OlympusSoundKey): HTMLAudioElement {
    const primary = new Audio(PRIMARY_URLS[key]);
    primary.preload = 'auto';

    primary.addEventListener(
      'error',
      () => {
        const fallback = new Audio(FALLBACK_URLS[key]);
        fallback.preload = 'auto';
        this.cache[key] = fallback;
      },
      { once: true }
    );

    return primary;
  }

  preload() {
    if (typeof window === 'undefined') return;
    (Object.keys(PRIMARY_URLS) as OlympusSoundKey[]).forEach((key) => {
      if (!this.cache[key]) {
        this.cache[key] = this.createAudio(key);
      }
    });
  }

  play(key: OlympusSoundKey, volume = 0.8) {
    if (this.muted || typeof window === 'undefined') return;
    const base = this.cache[key] ?? this.createAudio(key);
    this.cache[key] = base;

    const instance = base.cloneNode(true) as HTMLAudioElement;
    instance.volume = Math.min(1, Math.max(0, volume));

    void instance.play().catch(() => {
      const fb = new Audio(FALLBACK_URLS[key]);
      fb.volume = instance.volume;
      void fb.play().catch(() => {});
    });
  }
}

export const olympusSound = new OlympusSoundManager();
