// Word Garden — boot and the game loop. Screens: title, play, won, lost.
// ?seed=N fixes the garden. ?shot=start|play|word|win (with &seed=N) stages
// that scene instead of running the game, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, SAVE_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, dailySeed } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_LOST, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON, createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const world = createWorld();
const renderer = createRenderer();
const audio = createAudio();
const status = document.getElementById('status');
const muteBtn = document.getElementById('btn-mute');
const continueBtn = document.getElementById('btn-continue');

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off */ }
}
function readSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function writeSave() {
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(world.serialize())); } catch { /* storage off */ }
}
function clearSave() {
  try { window.localStorage.removeItem(SAVE_KEY); } catch { /* storage off */ }
}

function todayLabel() {
  return new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function runShot(name) {
  const scene = stageShot(name, world, seed);
  // Same test hook as the live game, so automated checks can read the scene.
  window.__game = { world, get screen() { return scene.screen; } };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let lastWeeds = 0;

  function refresh() {
    renderer.draw(world.state, screen, best);
    status.textContent = world.state.message;
    muteBtn.textContent = audio.muted ? '🔇 Muted' : '🔊 Sound on';
    const save = readSave();
    continueBtn.hidden = !(screen === SCREEN_TITLE && save && save.status === 'playing');
  }

  function endCheck() {
    if (world.state.status === 'won') {
      screen = SCREEN_WON;
      audio.win();
      if (world.state.score > best) { best = world.state.score; saveBest(best); }
      clearSave();
    } else if (world.state.status === 'lost') {
      screen = SCREEN_LOST;
      audio.lose();
      if (world.state.score > best) { best = world.state.score; saveBest(best); }
      clearSave();
    }
  }

  function newGame(mode) {
    const useMode = mode || world.state.mode || 'free';
    if (useMode === 'daily') world.reset('daily', dailySeed(), todayLabel());
    else world.reset('free', Math.floor(Math.random() * 4294967296));
    lastWeeds = 0;
    screen = SCREEN_PLAY;
    writeSave();
    refresh();
  }

  createInput({
    onTile(index) {
      if (screen !== SCREEN_PLAY) return;
      const result = world.selectTile(index);
      if (result.ok) audio.click();
      else if (result.reason) { audio.invalid(); renderer.shake([index]); }
      refresh();
    },
    onLetter(letter) {
      if (screen !== SCREEN_PLAY) return;
      // Type the word as a whole: find a touching path spelling everything
      // typed so far, so a greedy first pick can never trap the player on a
      // dead-end tile. If no such path exists, the letter is refused.
      const buffer = world.currentWord() + letter;
      const path = world.findPathForWord(buffer);
      if (!path) {
        world.state.message = `No “${buffer}” in the garden — try another letter.`;
        world.state.messageKind = 'bad';
        audio.invalid();
      } else {
        world.setSelection(path);
        audio.click();
      }
      refresh();
    },
    onSubmit() {
      if (screen !== SCREEN_PLAY) {
        if (screen === SCREEN_TITLE) newGame('daily');
        return;
      }
      const before = world.state.score;
      const result = world.submit();
      if (result.ok) {
        if (result.lineBonus) audio.bloom();
        else audio.valid();
      } else audio.invalid();
      void before;
      endCheck();
      if (screen === SCREEN_PLAY) writeSave();
      refresh();
    },
    onCancel() {
      const help = document.getElementById('help-modal');
      if (!help.hidden) { help.hidden = true; return; }
      if (screen !== SCREEN_PLAY) return;
      world.clearSelection();
      refresh();
    },
    onBackspace() {
      if (screen !== SCREEN_PLAY) return;
      const sel = world.state.selection;
      if (sel.length > 0) { sel.pop(); audio.click(); refresh(); }
    },
    onClearWeed() {
      if (screen !== SCREEN_PLAY) return;
      const result = world.clearWeedPaid();
      if (result.ok) { audio.click(); writeSave(); }
      else audio.invalid();
      refresh();
    },
    onMute() { audio.toggleMute(); refresh(); },
    onHelp() { document.getElementById('help-modal').hidden = false; },
    onCloseHelp() { document.getElementById('help-modal').hidden = true; },
    onNewGame(mode) { newGame(mode); },
    onContinue() {
      const save = readSave();
      if (!save) return;
      world.restore(save);
      lastWeeds = world.state.weeds;
      screen = SCREEN_PLAY;
      refresh();
    },
    onMenu() {
      screen = SCREEN_TITLE;
      refresh();
    },
  });

  // The weed clock: one tick a second, only while playing and visible.
  window.setInterval(() => {
    if (screen !== SCREEN_PLAY || document.hidden) return;
    const weedsBefore = world.state.weeds;
    world.tick(1);
    if (world.state.weeds > weedsBefore) audio.weed();
    endCheck();
    if (screen === SCREEN_PLAY) writeSave();
    refresh();
  }, 1000);

  // Test hook (read-only handle for automated checks; the game never uses it).
  window.__game = { world, get screen() { return screen; } };

  refresh();
}

if (shot) runShot(shot);
else runGame();
