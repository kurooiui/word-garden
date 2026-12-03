// Word Garden — every tuning number and colour in one place.
// A 5x5 letter garden: form words from adjacent letters, harvest flowers.
// One clear mechanic, two modes (Daily Puzzle / Free Play), target 10 flowers.

export const GRID = 5;
export const GRID_SIZE = GRID * GRID;
export const TARGET_FLOWERS = 10;

export const MIN_WORD = 3;
export const MAX_WORD = 7;

/** Points by word length: 3 letters 10, 4 letters 20, 5 letters 40, 6+ letters 80. */
export const POINTS = { 3: 10, 4: 20, 5: 40, 6: 80 };
export function pointsFor(length) {
  if (length <= 3) return POINTS[3];
  if (length === 4) return POINTS[4];
  if (length === 5) return POINTS[5];
  return POINTS[6];
}

/** Three flowers in a row, column or diagonal: bonus points, and they bloom. */
export const LINE_BONUS = 50;
/** Combo: each valid word in a row adds this per combo step (combo 2 = +5, combo 3 = +10, ...). */
export const COMBO_STEP = 5;

/** A weed sprouts on a random tile every WEED_INTERVAL seconds of play. */
export const WEED_INTERVAL = 20;
/** Six weeds at once and the garden is overgrown: you lose. */
export const WEED_MAX = 6;
/** The Clear Weed button: cost in points, and how many times it can be used per game. */
export const CLEAR_WEED_COST = 15;
export const CLEAR_WEED_MAX = 3;

/** Letters used to fill empty garden tiles (common letters, plenty of vowels). */
export const FILL_LETTERS = 'EEEEAAAAIIOOOOUUUNNSSSTTRRLLCDDMMPPHHBBFFGGYYWWKKVJXQZ';

export const PALETTE = {
  page: '#f4efe2',
  soil: '#8a6a4b',
  soilDark: '#6b4f36',
  grass: '#5d9b4a',
  grassLight: '#7fb069',
  leaf: '#2f7d32',
  flower: '#e85d9e',
  bloom: '#ff8fab',
  weed: '#4a7c2f',
  tile: '#fffaf0',
  tileSelected: '#ffd166',
  tileNext: '#e8f5c8',
  tileFlower: '#fde7f0',
  tileWeed: '#d9e8c9',
  ink: '#2b2118',
  muted: '#6d5c4a',
  panel: '#fffdf6',
  accent: '#d95f2b',
  good: '#2f7d32',
  bad: '#b3261e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where a game in progress and the best score are kept (this browser only). */
export const SAVE_KEY = 'word-garden.save.v1';
export const BEST_KEY = 'word-garden.best.v1';
export const MUTED_KEY = 'word-garden.muted.v1';
