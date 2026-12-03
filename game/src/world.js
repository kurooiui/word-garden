// Word Garden — the rules and state, with no drawing and no browser in it.
// A 5x5 garden of letters. Click or type letters in a chain (each next letter
// must touch the last, in any of 8 directions) to spell a word from the
// dictionary. A valid word plants a flower on every tile it used. Ten flowers
// wins. A weed sprouts every 20 seconds; six weeds at once loses the garden.
import {
  CLEAR_WEED_COST, CLEAR_WEED_MAX, COMBO_STEP, FILL_LETTERS, GRID, GRID_SIZE,
  LINE_BONUS, MAX_WORD, MIN_WORD, POINTS, TARGET_FLOWERS, WEED_INTERVAL, WEED_MAX,
  pointsFor,
} from './config.js';
import { createRandom } from './random.js';
import { DEF } from './words.js';

const WORDS = Object.keys(DEF);
const WORD_SET = new Set(WORDS);

export function neighbours(index) {
  const r = Math.floor(index / GRID);
  const c = index % GRID;
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < GRID && nc >= 0 && nc < GRID) out.push(nr * GRID + nc);
    }
  }
  return out;
}

export function isAdjacent(a, b) {
  return neighbours(a).includes(b);
}

/** Seed for the Daily Puzzle: today's date as YYYYMMDD, so everyone gets one grid. */
export function dailySeed(date = new Date()) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

/** All distinct dictionary words (length 3-5) findable on these letters. */
function findableWords(letters) {
  const found = new Set();
  const path = [];
  const used = new Set();
  function dfs(index) {
    path.push(index);
    used.add(index);
    if (path.length >= MIN_WORD) {
      const word = path.map((i) => letters[i]).join('');
      if (WORD_SET.has(word)) found.add(word);
    }
    if (path.length < 5) {
      for (const next of neighbours(index)) {
        if (!used.has(next)) dfs(next);
      }
    }
    path.pop();
    used.delete(index);
  }
  for (let start = 0; start < GRID_SIZE; start += 1) dfs(start);
  return found;
}

/** Lay a few real words along random walks, then fill the rest with common letters. */
function generateLetters(random) {
  const letters = new Array(GRID_SIZE).fill('');
  const occupied = new Set();
  const pool = WORDS.filter((w) => w.length >= 4 && w.length <= 6);
  // Shuffle the pool with the seeded random.
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let placed = 0;
  for (const word of pool) {
    if (placed >= 4) break;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const start = Math.floor(random() * GRID_SIZE);
      if (occupied.has(start)) continue;
      const path = [start];
      let ok = true;
      for (let step = 1; step < word.length; step += 1) {
        const options = neighbours(path[path.length - 1]).filter((n) => !occupied.has(n));
        if (options.length === 0) { ok = false; break; }
        path.push(options[Math.floor(random() * options.length)]);
      }
      if (!ok) continue;
      path.forEach((cell, i) => { letters[cell] = word[i]; occupied.add(cell); });
      placed += 1;
      break;
    }
  }
  for (let i = 0; i < GRID_SIZE; i += 1) {
    if (letters[i] === '') letters[i] = FILL_LETTERS[Math.floor(random() * FILL_LETTERS.length)];
  }
  return letters;
}

/** Build a grid that really has words in it; retry with fresh letters until it does. */
function buildGrid(seed) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const random = createRandom(seed + attempt * 7919);
    const letters = generateLetters(random);
    if (findableWords(letters).size >= 12) return { letters, seed: seed + attempt * 7919 };
  }
  const random = createRandom(seed);
  return { letters: generateLetters(random), seed };
}

function emptyTiles() {
  return Array.from({ length: GRID_SIZE }, (_, i) => ({
    letter: '', flower: false, bloom: false, weed: false,
  }));
}

export function createWorld() {
  const state = {
    mode: 'free', seed: 1, dateLabel: '',
    tiles: emptyTiles(), selection: [],
    found: [], score: 0, combo: 0, bestCombo: 0,
    flowers: 0, weeds: 0, weedOrder: [], clearsUsed: 0,
    weedTimer: WEED_INTERVAL, elapsed: 0,
    status: 'playing', // 'playing' | 'won' | 'lost'
    message: '', messageKind: 'info',
    lastWord: null, // { word, def, points }
    linesBonused: [],
  };

  function reset(mode, seed, dateLabel = '') {
    const built = buildGrid(seed);
    state.mode = mode;
    state.seed = built.seed;
    state.dateLabel = dateLabel;
    state.tiles = emptyTiles();
    built.letters.forEach((letter, i) => { state.tiles[i].letter = letter; });
    state.selection = [];
    state.found = [];
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.flowers = 0;
    state.weeds = 0;
    state.weedOrder = [];
    state.clearsUsed = 0;
    state.weedTimer = WEED_INTERVAL;
    state.elapsed = 0;
    state.status = 'playing';
    state.message = mode === 'daily'
      ? `Daily Puzzle — one grid for everyone today. Harvest ${TARGET_FLOWERS} flowers to win.`
      : `Free Play — harvest ${TARGET_FLOWERS} flowers to win.`;
    state.messageKind = 'info';
    state.lastWord = null;
    state.linesBonused = [];
  }

  function currentWord() {
    return state.selection.map((i) => state.tiles[i].letter).join('');
  }

  function selectTile(index) {
    if (state.status !== 'playing') return { ok: false };
    const tile = state.tiles[index];
    if (tile.weed) {
      state.message = 'That tile is choked with weeds — clear it first.';
      state.messageKind = 'bad';
      return { ok: false, reason: 'weed' };
    }
    const last = state.selection[state.selection.length - 1];
    if (index === last) {
      state.selection.pop();
      return { ok: true, toggledOff: true };
    }
    if (state.selection.includes(index)) return { ok: false };
    if (state.selection.length > 0 && !isAdjacent(last, index)) {
      state.message = 'Letters must touch — pick a neighbour of the last letter.';
      state.messageKind = 'bad';
      return { ok: false, reason: 'not-adjacent' };
    }
    if (state.selection.length >= MAX_WORD) {
      state.message = `Words are at most ${MAX_WORD} letters.`;
      state.messageKind = 'bad';
      return { ok: false, reason: 'too-long' };
    }
    state.selection.push(index);
    return { ok: true };
  }

  function clearSelection() {
    state.selection = [];
  }

  /** Replace the current pick with a given path (used by keyboard typing). */
  function setSelection(path) {
    state.selection = [...path];
  }

  /** A path of tiles spelling `word`, avoiding weeds; null when it cannot be spelled. */
  function findPathForWord(word) {
    const letters = word.split('');
    const path = [];
    const used = new Set();
    function dfs(pos, index) {
      if (state.tiles[index].weed) return false;
      path.push(index);
      used.add(index);
      if (pos === letters.length - 1) return true;
      for (const next of neighbours(index)) {
        if (used.has(next) || state.tiles[next].letter !== letters[pos + 1]) continue;
        if (dfs(pos + 1, next)) return true;
      }
      path.pop();
      used.delete(index);
      return false;
    }
    for (let start = 0; start < GRID_SIZE; start += 1) {
      if (state.tiles[start].letter !== letters[0]) continue;
      path.length = 0;
      used.clear();
      if (dfs(0, start)) return [...path];
    }
    return null;
  }

  /** Any valid word on the board that has not been harvested yet (longer first). */
  function findAnyWord() {
    const foundSet = new Set(state.found);
    const path = [];
    const used = new Set();
    let best = null;
    function dfs(index) {
      path.push(index);
      used.add(index);
      if (path.length >= MIN_WORD) {
        const word = path.map((i) => state.tiles[i].letter).join('');
        if (WORD_SET.has(word) && !foundSet.has(word) && !path.some((i) => state.tiles[i].weed)) {
          if (!best || word.length > best.word.length) best = { word, path: [...path] };
        }
      }
      if (path.length < 6 && !best) {
        for (const next of neighbours(index)) if (!used.has(next)) dfs(next);
      }
      path.pop();
      used.delete(index);
    }
    for (let start = 0; start < GRID_SIZE && !best; start += 1) dfs(start);
    return best;
  }

  function checkLines() {
    let bonus = 0;
    const windows = [];
    for (let r = 0; r < GRID; r += 1) {
      for (let c = 0; c <= GRID - 3; c += 1) windows.push([r * GRID + c, r * GRID + c + 1, r * GRID + c + 2]);
    }
    for (let c = 0; c < GRID; c += 1) {
      for (let r = 0; r <= GRID - 3; r += 1) windows.push([r * GRID + c, (r + 1) * GRID + c, (r + 2) * GRID + c]);
    }
    for (let r = 0; r <= GRID - 3; r += 1) {
      for (let c = 0; c <= GRID - 3; c += 1) windows.push([r * GRID + c, (r + 1) * GRID + c + 1, (r + 2) * GRID + c + 2]);
    }
    for (let r = 0; r <= GRID - 3; r += 1) {
      for (let c = 2; c < GRID; c += 1) windows.push([r * GRID + c, (r + 1) * GRID + c - 1, (r + 2) * GRID + c - 2]);
    }
    for (const win of windows) {
      const key = win.join(',');
      if (state.linesBonused.includes(key)) continue;
      if (win.every((i) => state.tiles[i].flower)) {
        state.linesBonused.push(key);
        win.forEach((i) => { state.tiles[i].bloom = true; });
        bonus += LINE_BONUS;
      }
    }
    return bonus;
  }

  function submit() {
    if (state.status !== 'playing') return { ok: false };
    const word = currentWord();
    if (word.length < MIN_WORD) {
      state.combo = 0;
      state.message = `“${word || '—'}” is too short — words need at least ${MIN_WORD} letters.`;
      state.messageKind = 'bad';
      clearSelection();
      return { ok: false, reason: 'short' };
    }
    if (!WORD_SET.has(word)) {
      state.combo = 0;
      state.message = `“${word}” is not in the garden dictionary — try another path.`;
      state.messageKind = 'bad';
      clearSelection();
      return { ok: false, reason: 'invalid' };
    }
    if (state.found.includes(word)) {
      state.combo = 0;
      state.message = `“${word}” is already harvested — find a new word.`;
      state.messageKind = 'bad';
      clearSelection();
      return { ok: false, reason: 'already' };
    }
    const path = [...state.selection];
    const base = pointsFor(word.length);
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const comboBonus = (state.combo - 1) * COMBO_STEP;
    // Plant a flower on every tile the word used; count the new ones.
    let newFlowers = 0;
    for (const i of path) {
      if (!state.tiles[i].flower) { state.tiles[i].flower = true; newFlowers += 1; }
    }
    state.flowers += newFlowers;
    // A word that runs beside a weed pulls the weed out.
    let weedsCleared = 0;
    const near = new Set();
    for (const i of path) for (const n of neighbours(i)) near.add(n);
    for (const n of near) {
      if (state.tiles[n].weed) {
        state.tiles[n].weed = false;
        state.weedOrder = state.weedOrder.filter((w) => w !== n);
        state.weeds -= 1;
        weedsCleared += 1;
      }
    }
    const lineBonus = checkLines();
    const total = base + comboBonus + lineBonus;
    state.score += total;
    state.found.push(word);
    state.lastWord = { word, def: DEF[word] || '', points: total };
    state.message = `“${word}” — ${DEF[word] || 'a garden word'} · +${total} points`
      + (lineBonus ? ` (includes +${LINE_BONUS} for three in a row!)` : '')
      + (weedsCleared ? ` · cleared ${weedsCleared} weed${weedsCleared > 1 ? 's' : ''}!` : '');
    state.messageKind = 'good';
    clearSelection();
    if (state.flowers >= TARGET_FLOWERS) state.status = 'won';
    return { ok: true, word, points: total, newFlowers, weedsCleared, lineBonus };
  }

  function spawnWeed() {
    if (state.status !== 'playing') return false;
    const candidates = [];
    for (let i = 0; i < GRID_SIZE; i += 1) {
      if (!state.tiles[i].weed && !state.tiles[i].flower) candidates.push(i);
    }
    if (candidates.length === 0) return false;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    state.tiles[pick].weed = true;
    state.weedOrder.push(pick);
    state.weeds += 1;
    state.message = 'A weed sprouted! Spell a word beside it to pull it out, or use Clear Weed.';
    state.messageKind = 'bad';
    if (state.weeds >= WEED_MAX) state.status = 'lost';
    return true;
  }

  function clearWeedPaid() {
    if (state.status !== 'playing') return { ok: false };
    if (state.weeds === 0) return { ok: false, reason: 'no-weeds' };
    if (state.clearsUsed >= CLEAR_WEED_MAX) return { ok: false, reason: 'maxed' };
    if (state.score < CLEAR_WEED_COST) return { ok: false, reason: 'poor' };
    const pick = state.weedOrder.shift();
    state.tiles[pick].weed = false;
    state.weeds -= 1;
    state.score -= CLEAR_WEED_COST;
    state.clearsUsed += 1;
    state.message = `Cleared a weed for ${CLEAR_WEED_COST} points (${CLEAR_WEED_MAX - state.clearsUsed} clears left).`;
    state.messageKind = 'info';
    return { ok: true };
  }

  /** One second of play: the weed clock ticks down, then a weed sprouts. */
  function tick(dt) {
    if (state.status !== 'playing') return;
    state.elapsed += dt;
    state.weedTimer -= dt;
    if (state.weedTimer <= 0) {
      spawnWeed();
      state.weedTimer += WEED_INTERVAL;
    }
  }

  function serialize() {
    return {
      mode: state.mode, seed: state.seed, dateLabel: state.dateLabel,
      letters: state.tiles.map((t) => t.letter),
      flower: state.tiles.map((t) => t.flower),
      bloom: state.tiles.map((t) => t.bloom),
      weed: state.tiles.map((t) => t.weed),
      found: [...state.found], score: state.score, combo: state.combo,
      bestCombo: state.bestCombo, flowers: state.flowers, weeds: state.weeds,
      weedOrder: [...state.weedOrder], clearsUsed: state.clearsUsed,
      weedTimer: state.weedTimer, elapsed: state.elapsed, status: state.status,
      linesBonused: [...state.linesBonused],
    };
  }

  function restore(data) {
    state.mode = data.mode;
    state.seed = data.seed;
    state.dateLabel = data.dateLabel || '';
    state.tiles = emptyTiles();
    data.letters.forEach((letter, i) => { state.tiles[i].letter = letter; });
    data.flower.forEach((v, i) => { state.tiles[i].flower = v; });
    data.bloom.forEach((v, i) => { state.tiles[i].bloom = v; });
    data.weed.forEach((v, i) => { state.tiles[i].weed = v; });
    state.selection = [];
    state.found = [...data.found];
    state.score = data.score;
    state.combo = data.combo || 0;
    state.bestCombo = data.bestCombo || 0;
    state.flowers = data.flowers;
    state.weeds = data.weeds;
    state.weedOrder = [...data.weedOrder];
    state.clearsUsed = data.clearsUsed;
    state.weedTimer = data.weedTimer;
    state.elapsed = data.elapsed || 0;
    state.status = data.status;
    state.linesBonused = [...(data.linesBonused || [])];
    state.message = state.status === 'won' ? 'Garden complete!' : state.status === 'lost' ? 'The weeds took over.' : 'Welcome back — your garden was saved.';
    state.messageKind = 'info';
    state.lastWord = null;
  }

  reset('free', 1);
  return {
    state, reset, selectTile, clearSelection, setSelection, currentWord, submit,
    spawnWeed, clearWeedPaid, tick, serialize, restore,
    findPathForWord, findAnyWord, neighbours,
  };
}
