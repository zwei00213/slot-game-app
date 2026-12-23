export type GameRoomConfig = {
  id: string;
  title: string;
  badge: string;
  imageUrl: string;
  embedUrl?: string;
  isActive: boolean;
  minBet: number;
  maxBet: number;
  betSteps: number[]; // ကစားသမား ရွေးနိုင်မည့် လောင်းကြေးပမာဏများ
  winMultiplier: number;
  winChancePct: number; // 0 - 100
};

export const GAME_CONFIG_STORAGE_KEY = 'slot777_admin_rooms_v1';
export const PLAYER_BALANCE_STORAGE_KEY = 'slot777_player_balance_v1';

export const DEFAULT_GAME_ROOMS: GameRoomConfig[] = [
  {
    id: 'african-buffalo',
    title: 'AFRICAN BUFFALO',
    badge: 'WILD 500X',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/2c892578-5715-4db9-a07a-1861249f0052',
    isActive: true,
    minBet: 100,
    maxBet: 50000,
    betSteps: [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000],
    winMultiplier: 3,
    winChancePct: 35,
  },
  {
    id: 'pirate-fortune',
    title: 'PIRATE FORTUNE',
    badge: '9-LINE 3x5',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/9489cd28-6e70-40b8-8ca3-cef5c0454d66',
    isActive: true,
    minBet: 500,
    maxBet: 100000,
    betSteps: [500, 1000, 2500, 5000, 10000, 25000, 50000, 100000],
    winMultiplier: 4,
    winChancePct: 30,
  },
  {
    id: 'savage-buffalo-spirit',
    title: 'SAVAGE BUFFALO SPIRIT',
    badge: 'WHITE BUFFALO',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/2c892578-5715-4db9-a07a-1861249f0052',
    isActive: true,
    minBet: 100,
    maxBet: 20000,
    betSteps: [100, 300, 500, 1000, 3000, 5000, 10000, 20000],
    winMultiplier: 2,
    winChancePct: 30,
  },
  {
    id: 'fire-link',
    title: 'ULTIMATE FIRE LINK',
    badge: 'JACKPOT TREE',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/bd455aea-d050-40b9-ac37-e99aceae61ad',
    isActive: true,
    minBet: 1000,
    maxBet: 200000,
    betSteps: [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000],
    winMultiplier: 3,
    winChancePct: 28,
  },
];

export function loadGameRooms(): GameRoomConfig[] {
  if (typeof window === 'undefined') return DEFAULT_GAME_ROOMS;

  try {
    const raw = window.localStorage.getItem(GAME_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_GAME_ROOMS;

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_GAME_ROOMS;
    }

    return parsed;
  } catch {
    return DEFAULT_GAME_ROOMS;
  }
}

export function saveGameRooms(rooms: GameRoomConfig[]): void {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(GAME_CONFIG_STORAGE_KEY, JSON.stringify(rooms));
  } catch {
    // storage fallback
  }
}