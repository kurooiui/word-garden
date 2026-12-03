// Word Garden — drawing only, and it draws DOM, not canvas: the garden is a grid
// of real buttons, so the game is readable, clickable and legible in screenshots.
// draw(state, screen, best) repaints everything from the world state; it never
// changes the rules. Screens: 'title', 'play', 'won', 'lost'.
import {
  CLEAR_WEED_COST, CLEAR_WEED_MAX, GRID_SIZE, TARGET_FLOWERS, WEED_INTERVAL,
  WEED_MAX, pointsFor,
} from './config.js';
import { DEF } from './words.js';
import { neighbours } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WON = 'won';
export const SCREEN_LOST = 'lost';

function fmtTime(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer() {
  const grid = document.getElementById('grid');
  const tiles = [];
  for (let i = 0; i < GRID_SIZE; i += 1) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile';
    btn.dataset.index = String(i);
    btn.setAttribute('role', 'gridcell');
    const mark = document.createElement('span');
    mark.className = 'mark';
    btn.append(mark);
    const letter = document.createElement('span');
    letter.className = 'letter';
    btn.append(letter);
    grid.append(btn);
    tiles.push(btn);
  }

  const $ = (id) => document.getElementById(id);
  const els = {
    mode: $('hud-mode'), score: $('hud-score'), best: $('hud-best'),
    flowers: $('hud-flowers'), flowerBar: $('flower-bar'),
    combo: $('hud-combo'), time: $('hud-time'),
    weeds: $('hud-weeds'), weedBar: $('weed-bar'), weedNote: $('weed-note'),
    bank: $('word-bank'), foundCount: $('found-count'),
    current: $('current'), message: $('message'),
    submit: $('btn-submit'), clearWeed: $('btn-clear-weed'),
    title: $('screen-title'), end: $('screen-end'),
    endTitle: $('end-title'), endLines: $('end-lines'), endStats: $('end-stats'),
    titleBest: $('title-best'),
  };

  function drawGrid(state) {
    const last = state.selection[state.selection.length - 1];
    const nextSet = last === undefined ? new Set() : new Set(neighbours(last));
    for (let i = 0; i < GRID_SIZE; i += 1) {
      const tile = state.tiles[i];
      const btn = tiles[i];
      const order = state.selection.indexOf(i);
      btn.classList.toggle('sel', order >= 0);
      btn.classList.toggle('next', nextSet.has(i) && order < 0 && !tile.weed);
      btn.classList.toggle('flower', tile.flower);
      btn.classList.toggle('bloom', tile.bloom);
      btn.classList.toggle('weed', tile.weed);
      btn.querySelector('.letter').textContent = tile.letter;
      btn.querySelector('.mark').textContent = tile.weed ? '🌿'
        : tile.bloom ? '🌺' : tile.flower ? '🌸'
        : order >= 0 ? String(order + 1) : '';
      btn.setAttribute('aria-label', `Tile ${tile.letter}${tile.flower ? ', flowered' : ''}${tile.weed ? ', weed' : ''}`);
    }
  }

  function drawBank(state) {
    els.foundCount.textContent = String(state.found.length);
    els.bank.innerHTML = '';
    if (state.found.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'No words harvested yet.';
      els.bank.append(li);
      return;
    }
    for (const word of state.found) {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = word;
      li.append(b, ` — ${DEF[word] || 'a garden word'}`);
      els.bank.append(li);
    }
  }

  function draw(state, screen, best) {
    els.mode.textContent = state.mode === 'daily'
      ? `📅 Daily Puzzle${state.dateLabel ? ` — ${state.dateLabel}` : ''}`
      : '🎲 Free Play';
    els.score.textContent = String(state.score);
    els.best.textContent = String(Math.max(best, state.score));
    els.flowers.textContent = `🌸 ${state.flowers} / ${TARGET_FLOWERS}`;
    els.flowerBar.style.width = `${Math.min(100, (state.flowers / TARGET_FLOWERS) * 100)}%`;
    els.combo.textContent = state.combo >= 2 ? `×${state.combo} streak` : state.combo === 1 ? '×1' : '—';
    els.time.textContent = fmtTime(state.elapsed);
    els.weeds.textContent = `🌿 ${state.weeds} / ${WEED_MAX}`;
    els.weedBar.style.width = `${Math.max(0, Math.min(100, (state.weedTimer / WEED_INTERVAL) * 100))}%`;
    els.weedNote.textContent = state.status === 'playing'
      ? `Next weed in ${Math.ceil(state.weedTimer)} s. Spell a word beside a weed to pull it out.`
      : state.status === 'won' ? 'The garden is in full bloom!' : 'The weeds took over the garden.';
    els.titleBest.textContent = best > 0 ? `Best score so far: ${best} points.` : '';

    drawGrid(state);
    drawBank(state);

    const word = state.selection.map((i) => state.tiles[i].letter).join('');
    els.current.innerHTML = word
      ? `${word} <span class="hint">· ${word.length >= 3 ? `worth ${pointsFor(word.length)} pts — press Enter` : `${3 - word.length} more letter${3 - word.length > 1 ? 's' : ''} to spell a word`}</span>`
      : '<span class="hint">Pick letters, then Submit — or type them</span>';
    els.message.textContent = state.message;
    els.message.className = state.messageKind;

    const playing = screen === SCREEN_PLAY;
    els.submit.disabled = !playing;
    $('btn-cancel').disabled = !playing;
    els.clearWeed.disabled = !playing || state.weeds === 0
      || state.clearsUsed >= CLEAR_WEED_MAX || state.score < CLEAR_WEED_COST;
    els.clearWeed.textContent = `🧹 Clear weed −${CLEAR_WEED_COST} pts (${CLEAR_WEED_MAX - state.clearsUsed} left)`;

    els.title.hidden = screen !== SCREEN_TITLE;
    els.end.hidden = !(screen === SCREEN_WON || screen === SCREEN_LOST);
    if (screen === SCREEN_WON || screen === SCREEN_LOST) {
      const won = screen === SCREEN_WON;
      els.endTitle.textContent = won ? '🌻 Garden complete!' : '🥀 The weeds won…';
      els.endLines.textContent = won
        ? `You harvested ${state.flowers} flowers and bloomed the garden. What a harvest!`
        : `The garden was overrun by ${WEED_MAX} weeds after ${state.found.length} words. Try a fresh bed!`;
      els.endStats.textContent = `Score ${state.score} · Best ${Math.max(best, state.score)} · `
        + `${state.found.length} words · Best combo ×${state.bestCombo} · ${fmtTime(state.elapsed)} played.`;
    }
  }

  /** A quick shake on tiles that refused a pick (not adjacent, or weedy). */
  function shake(indices) {
    for (const i of indices) {
      const btn = tiles[i];
      btn.classList.remove('shake');
      void btn.offsetWidth; // restart the animation
      btn.classList.add('shake');
    }
  }

  return { draw, shake, tiles };
}
