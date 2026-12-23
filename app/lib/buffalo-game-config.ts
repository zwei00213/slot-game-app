import { SlotSymbolConfig } from '@/app/lib/symbol-config';

export const AFRICAN_BUFFALO_SYMBOLS: SlotSymbolConfig[] = [
  {
    id: 'af-buffalo-wild',
    label: 'BUFFALO',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/Gemini_Generated_Image_6fng8a6fng8a6fng',
    accent: 'from-amber-400/40 via-orange-700/40 to-amber-950/90',
    border: 'border-amber-300',
    basePay3: 50,
    basePay4: 100,
    basePay5: 250,
  },
  {
    id: 'af-savanna-sunset',
    label: 'WILD',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/45d51c8b-f95e-433f-8834-c597987f4930',
    accent: 'from-orange-500/35 via-amber-700/30 to-rose-950/90',
    border: 'border-orange-300',
    basePay3: 0,
    basePay4: 0,
    basePay5: 0,
  },
  {
    id: 'af-gold-scatter',
    label: 'SCATTER',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/40b49272-4d40-49a4-a6fe-c4b12921b066',
    accent: 'from-yellow-400/35 via-amber-600/30 to-amber-950/90',
    border: 'border-yellow-300',
    basePay3: 2,
    basePay4: 10,
    basePay5: 20,
  },
  {
    id: 'af-lion-chief',
    label: 'LION',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/460e5ad4-7952-4ad7-bc06-b8d53d0a5806',
    accent: 'from-yellow-500/30 to-stone-950/90',
    border: 'border-yellow-300/80',
    basePay3: 50,
    basePay4: 100,
    basePay5: 150,
  },
  {
    id: 'af-elephant',
    label: 'ELEPHANT',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/03316a0d-d038-4e16-b871-939ec2fa7cac',
    accent: 'from-emerald-500/25 to-zinc-950/90',
    border: 'border-emerald-300/75',
    basePay3: 50,
    basePay4: 100,
    basePay5: 150,
  },
  {
    id: 'af-mountain-goat',
    label: 'GOAT',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/460e5ad4-7952-4ad7-bc06-b8d53d0a5806',
    accent: 'from-purple-500/25 to-slate-950/90',
    border: 'border-purple-300/75',
    basePay3: 20,
    basePay4: 80,
    basePay5: 120,
  },
  {
    id: 'af-card-a',
    label: 'A',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/f7b3e468-b302-40c2-adb0-e79e1dbec7ae',
    accent: 'from-red-500/20 to-zinc-950/90',
    border: 'border-red-400/65',
    basePay3: 10,
    basePay4: 50,
    basePay5: 80,
  },
  {
    id: 'af-card-k',
    label: 'K',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/460c5f29-ae2a-49cb-9e23-09eee58b6b34',
    accent: 'from-amber-500/20 to-zinc-950/90',
    border: 'border-amber-400/65',
    basePay3: 10,
    basePay4: 50,
    basePay5: 80,
  },
  {
    id: 'af-card-q',
    label: 'Q',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/f04f7732-4012-4846-9ffb-0828a8fd9aae',
    accent: 'from-fuchsia-500/20 to-zinc-950/90',
    border: 'border-fuchsia-400/65',
    basePay3: 5,
    basePay4: 20,
    basePay5: 60,
  },
  {
    id: 'af-card-10',
    label: '10',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/19b6d7ff-1bff-475f-8601-c32ec3206899',
    accent: 'from-sky-500/20 to-zinc-950/90',
    border: 'border-sky-400/65',
    basePay3: 5,
    basePay4: 10,
    basePay5: 60,
  },
  {
    id: 'af-card-9',
    label: '9',
    emoji: '',
    imageUrl:
      'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/9ebf1471-e2c8-4e47-98d2-95c04bb717b7',
    accent: 'from-lime-500/20 to-zinc-950/90',
    border: 'border-lime-400/65',
    basePay3: 5,
    basePay4: 10,
    basePay5: 60,
  },
];

export const AFRICAN_BUFFALO_RULES = {
  freeGamesByScatterCount: {
    3: 8,
    4: 15,
    5: 20,
  } as Record<number, number>,
  freeGameRetriggerByScatterCount: {
    2: 5,
    3: 8,
    4: 15,
    5: 20,
  } as Record<number, number>,
  wildReels: [1, 2, 3],
  freeGameWildMultipliers: [2, 3],
};

export const AFRICAN_BUFFALO_THEME = {
  boardShellClass:
    'bg-gradient-to-b from-[#3b1506] via-[#260b04] to-[#140502] border-2 border-amber-400',
  headerBadgeText: 'AFRICAN BUFFALO • WILD SAVANNA 5x3',
  wildSymbolId: 'af-savanna-sunset',
  scatterSymbolId: 'af-gold-scatter',
  wildLineBonusMult: 1.5,
};