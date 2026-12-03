// Word Garden — the screenshot scenes behind ?shot=start|play|word|win.
// Each one plays the real rules forward from a fresh garden (same seed gives
// the same garden), harvesting real dictionary words through the world's own
// select/submit, so every frame is what a short game really looks like.
import { SCREEN_LOST, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';

/** Harvest one real word on the board: pick it, click its tiles, submit it. */
function harvestOne(world) {
  const found = world.findAnyWord();
  if (!found) return false;
  for (const index of found.path) world.selectTile(index);
  const result = world.submit();
  return result.ok;
}

export function stageShot(name, world, seed) {
  if (name === 'start') {
    world.reset('daily', seed, 'Today');
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'word') {
    world.reset('free', seed);
    harvestOne(world);
    // Leave a second word spelled out on the board, unsubmitted: the shot
    // shows the word in progress and its points, with its tiles lit up.
    const next = world.findAnyWord();
    if (next) {
      for (const index of next.path) world.selectTile(index);
      world.state.message = `“${next.word}” — worth ${next.word.length <= 3 ? 10 : next.word.length === 4 ? 20 : next.word.length === 5 ? 40 : 80} points. Press Enter to harvest it!`;
      world.state.messageKind = 'info';
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'win') {
    world.reset('free', seed);
    for (let i = 0; i < 30 && world.state.status === 'playing'; i += 1) {
      if (!harvestOne(world)) break;
    }
    return { screen: world.state.status === 'won' ? SCREEN_WON : SCREEN_PLAY, best: world.state.score };
  }
  // 'play' (and any other name): two words harvested, one weed sprouted, and
  // a third word half-spelled, mid-game.
  world.reset('free', seed);
  harvestOne(world);
  harvestOne(world);
  world.spawnWeed();
  const next = world.findAnyWord();
  if (next) {
    world.selectTile(next.path[0]);
    if (next.path[1] !== undefined) world.selectTile(next.path[1]);
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
