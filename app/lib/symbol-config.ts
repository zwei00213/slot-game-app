export type SpinTypeMode = 'smooth-drop' | 'turbo' | 'staggered';

export type SlotSymbolConfig = {
  id: string;
  label: string;
  emoji: string;
  imageUrl?: string; // ကိုယ်ပိုင် ပုံလင့်ခ် ထည့်ချင်ရင် ဒီမှာ ထည့်ပါ (Cloudinary / URL)
  accent: string;
  border: string;
  basePay3: number;
  basePay4: number;
  basePay5: number;
};

export type GameVisualAudioConfig = {
  spinType: SpinTypeMode;
  spinDurationMs: number;
  soundEnabled: boolean;
};

export const SYMBOL_CONFIG_STORAGE_KEY = 'slot777_symbols_v1';
export const AUDIO_SPIN_CONFIG_STORAGE_KEY = 'slot777_audio_spin_v1';

export const DEFAULT_GAME_SYMBOLS: SlotSymbolConfig[] = [
  {
    id: 'buffalo-wild',
    label: 'WILD',
    emoji: '🐃',
    imageUrl: '',
    accent: 'from-amber-500/35 to-amber-950/85',
    border: 'border-amber-400',
    basePay3: 3,
    basePay4: 8,
    basePay5: 25,
  },
  {
    id: 'sunset-scatter',
    label: 'SUNSET',
    emoji: '🌅',
    imageUrl: '',
    accent: 'from-orange-500/30 to-rose-950/85',
    border: 'border-orange-400/80',
    basePay3: 2,
    basePay4: 6,
    basePay5: 15,
  },
  {
    id: 'lion-king',
    label: 'LION',
    emoji: '🦁',
    imageUrl: '',
    accent: 'from-yellow-500/25 to-stone-950/85',
    border: 'border-yellow-400/75',
    basePay3: 2,
    basePay4: 5,
    basePay5: 12,
  },
  {
    id: 'eagle-soar',
    label: 'EAGLE',
    emoji: '🦅',
    imageUrl: '',
    accent: 'from-sky-500/25 to-slate-950/85',
    border: 'border-sky-400/75',
    basePay3: 1,
    basePay4: 4,
    basePay5: 9,
  },
  {
    id: 'card-a',
    label: 'A',
    emoji: '🅰️',
    imageUrl: '',
    accent: 'from-red-500/20 to-zinc-950/85',
    border: 'border-red-400/60',
    basePay3: 1,
    basePay4: 3,
    basePay5: 6,
  },
  {
    id: 'card-k',
    label: 'K',
    emoji: '👑',
    imageUrl: '',
    accent: 'from-purple-500/20 to-zinc-950/85',
    border: 'border-purple-400/60',
    basePay3: 1,
    basePay4: 2,
    basePay5: 5,
  },
  {
    id: 'card-q',
    label: 'Q',
    emoji: '💎',
    imageUrl: '',
    accent: 'from-emerald-500/20 to-zinc-950/85',
    border: 'border-emerald-400/60',
    basePay3: 1,
    basePay4: 2,
    basePay5: 5,
  },
  {
    id: 'card-j',
    label: 'J',
    emoji: '🪙',
    imageUrl: '',
    accent: 'from-amber-400/20 to-zinc-950/85',
    border: 'border-amber-300/60',
    basePay3: 1,
    basePay4: 2,
    basePay5: 4,
  },
];

export const DEFAULT_AUDIO_SPIN_CONFIG: GameVisualAudioConfig = {
  spinType: 'staggered',
  spinDurationMs: 750,
  soundEnabled: true,
};

export function loadGameSymbols(): SlotSymbolConfig[] {
  if (typeof window === 'undefined') return DEFAULT_GAME_SYMBOLS;
  try {
    const raw = window.localStorage.getItem(SYMBOL_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_GAME_SYMBOLS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_GAME_SYMBOLS;
    }
    return parsed;
  } catch {
    return DEFAULT_GAME_SYMBOLS;
  }
}

export function saveGameSymbols(symbols: SlotSymbolConfig[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SYMBOL_CONFIG_STORAGE_KEY,
      JSON.stringify(symbols)
    );
  } catch {
    // storage fallback
  }
}

export function loadAudioSpinConfig(): GameVisualAudioConfig {
  if (typeof window === 'undefined') return DEFAULT_AUDIO_SPIN_CONFIG;
  try {
    const raw = window.localStorage.getItem(AUDIO_SPIN_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO_SPIN_CONFIG;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_AUDIO_SPIN_CONFIG;
    }
    return {
      ...DEFAULT_AUDIO_SPIN_CONFIG,
      ...parsed,
    };
  } catch {
    return DEFAULT_AUDIO_SPIN_CONFIG;
  }
}

export function saveAudioSpinConfig(cfg: GameVisualAudioConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      AUDIO_SPIN_CONFIG_STORAGE_KEY,
      JSON.stringify(cfg)
    );
  } catch {
    // storage fallback
  }
}