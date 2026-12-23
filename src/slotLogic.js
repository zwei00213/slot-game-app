export const SYMBOL_CONFIGS = [
  {
    id: 'buffalo',
    label: 'ကျွဲ (Buffalo)',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804265',
    weight: 4,
    payouts: { 3: 40, 4: 150, 5: 600 },
  },
  {
    id: 'elephant',
    label: 'ဆင် (Elephant)',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804266',
    weight: 6,
    payouts: { 3: 30, 4: 100, 5: 400 },
  },
  {
    id: 'lion',
    label: 'ခြင်္သေ့ (Lion)',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804264',
    weight: 8,
    payouts: { 3: 25, 4: 80, 5: 300 },
  },
  {
    id: 'goat',
    label: 'ဆိတ် (Goat)',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804262_1',
    weight: 12,
    payouts: { 3: 15, 4: 45, 5: 180 },
  },
  {
    id: 'zebra',
    label: 'မြင်းကျား (Zebra)',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804260',
    weight: 14,
    payouts: { 3: 12, 4: 35, 5: 150 },
  },
  {
    id: 'a',
    label: 'A',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804261',
    weight: 45,
    payouts: { 3: 5, 4: 15, 5: 60 },
  },
  {
    id: 'k',
    label: 'K',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804259',
    weight: 50,
    payouts: { 3: 5, 4: 12, 5: 50 },
  },
  {
    id: 'q',
    label: 'Q',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804255',
    weight: 55,
    payouts: { 3: 3, 4: 10, 5: 40 },
  },
  {
    id: 'j',
    label: 'J',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804256',
    weight: 60,
    payouts: { 3: 3, 4: 10, 5: 40 },
  },
  {
    id: '10',
    label: '10',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804257',
    weight: 65,
    payouts: { 3: 2, 4: 8, 5: 30 },
  },
  {
    id: '9',
    label: '9',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804258',
    weight: 70,
    payouts: { 3: 2, 4: 8, 5: 30 },
  },
  {
    id: 'wild',
    label: 'WILD',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804263',
    weight: 5,
    payouts: { 3: 60, 4: 250, 5: 1000 },
    isWild: true,
  },
  {
    id: 'scatter',
    label: 'SCATTER',
    url: 'https://res.cloudinary.com/kobpguwb/image/upload/f_auto,q_auto/5809987224525804254',
    weight: 4,
    payouts: { 3: 10, 4: 50, 5: 250 },
    isScatter: true,
  },
];

export const WILD_SYMBOL_ID = 'wild';
export const SCATTER_SYMBOL_ID = 'scatter';

export function pickRandomSymbol(random = Math.random) {
  const totalWeight = SYMBOL_CONFIGS.reduce((total, config) => total + config.weight, 0);
  let roll = random() * totalWeight;
  for (const config of SYMBOL_CONFIGS) {
    if (roll < config.weight) return config.id;
    roll -= config.weight;
  }
  return SYMBOL_CONFIGS[SYMBOL_CONFIGS.length - 1].id;
}

export const PAYLINES = [
  { id: 1, rows: [1, 1, 1, 1, 1], color: '#ff3b30' },
  { id: 2, rows: [0, 0, 0, 0, 0], color: '#a8ff00' },
  { id: 3, rows: [2, 2, 2, 2, 2], color: '#168cff' },
  { id: 4, rows: [0, 1, 2, 1, 0], color: '#ffe600' },
  { id: 5, rows: [2, 1, 0, 1, 2], color: '#ff26d7' },
  { id: 6, rows: [1, 2, 2, 2, 1], color: '#00e5ff' },
  { id: 7, rows: [1, 0, 0, 0, 1], color: '#ff9417' },
  { id: 8, rows: [2, 1, 1, 1, 2], color: '#00eb91' },
  { id: 9, rows: [0, 1, 1, 1, 0], color: '#b329ff' },
];

export function calculateTotalBet(betPerLine, activePaylineIds) {
  if (!Number.isFinite(betPerLine) || betPerLine <= 0) {
    throw new RangeError('The bet per line must be a positive number');
  }
  if (
    !Array.isArray(activePaylineIds) ||
    activePaylineIds.length === 0 ||
    new Set(activePaylineIds).size !== activePaylineIds.length ||
    activePaylineIds.some((id) => !PAYLINES.some((payline) => payline.id === id))
  ) {
    throw new RangeError('Select one or more unique valid paylines');
  }
  return betPerLine * activePaylineIds.length;
}

function evaluatePayline(symbols, bet) {
  let bestWin = null;

  for (const config of SYMBOL_CONFIGS) {
    if (config.isScatter) continue;

    let matchCount = 0;
    for (const symbol of symbols) {
      if (symbol !== config.id && (config.isWild || symbol !== WILD_SYMBOL_ID)) {
        break;
      }
      matchCount += 1;
    }

    const multiplier = config.payouts[matchCount];
    if (multiplier && (!bestWin || multiplier > bestWin.multiplier)) {
      bestWin = {
        symbolId: config.id,
        matchCount,
        multiplier,
        payout: bet * multiplier,
      };
    }
  }

  return bestWin;
}

function evaluateScatter(grid, totalBet) {
  const scatterConfig = SYMBOL_CONFIGS.find((s) => s.isScatter);
  if (!scatterConfig) return null;

  const scatterCount = grid.flat().filter((id) => id === scatterConfig.id).length;
  const multiplier = scatterConfig.payouts[scatterCount];
  if (!multiplier) return null;

  return {
    line: 'SCATTER',
    symbolId: scatterConfig.id,
    matchCount: scatterCount,
    multiplier,
    payout: totalBet * multiplier,
  };
}

export function evaluateGrid(grid, betPerLine, activePaylineIds = PAYLINES.map(({ id }) => id)) {
  if (grid.length !== 5 || grid.some((reel) => reel.length !== 3)) {
    throw new RangeError('The slot grid must contain 5 reels with 3 rows each');
  }
  const totalBet = calculateTotalBet(betPerLine, activePaylineIds);
  const activePaylines = PAYLINES.filter(({ id }) => activePaylineIds.includes(id));

  const lineWins = activePaylines.flatMap((payline) => {
    const symbols = payline.rows.map((row, reelIndex) => grid[reelIndex][row]);
    const win = evaluatePayline(symbols, betPerLine);
    return win ? [{ line: payline.id, ...win }] : [];
  });

  const scatterWin = evaluateScatter(grid, totalBet);
  const wins = scatterWin ? [...lineWins, scatterWin] : lineWins;

  return {
    wins,
    totalWin: wins.reduce((total, win) => total + win.payout, 0),
  };
}