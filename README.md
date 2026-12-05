# Word Garden

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kurooiui/word-garden/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kurooiui/word-garden/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entry for make.fun **"Build a Word Game People Want to Play"** — [bounty page on make.fun](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

> Grow words, harvest flowers. A 5×5 garden of letters — spell words from
> letters that touch, bloom flowers, and mind the weeds.

- **Prize:** $100 total, top 10 paid (1st $30, 10th $1), entry fee $0
- **Final deadline:** Monday 7 Dec 2026, 04:00 WITA (blind rounds; Round 1
  closes Fri 4 Dec 11:46 AM — submit early, resubmit better versions)
- **Status:** game complete and tested. **NOT yet submitted to make.fun** —
  see "How to submit" below.

## How to play

Serve it, then open http://localhost:8080 (desktop Chrome):

```sh
node serve.ts            # or: bun serve.ts
```

Or just open `game/index.html` directly in a browser (double-click). The game
is 100% static files — no build step, no network requests, no CDN, no external
images or fonts. All art is CSS + emoji; all sound is synthesised WebAudio.
The dictionary (664 words with one-line definitions) lives in
`game/src/words.js`, so the game works fully offline.

1. **Pick a mode:** 📅 Daily Puzzle (today's date is the seed, so everyone
   plays the same garden) or 🎲 Free Play (random garden).
2. **Spell a word:** click letters that touch — sideways, up, down or
   diagonal — or type the letters. **Enter** submits, **Esc** cancels,
   **Backspace** drops the last letter.
3. **Harvest:** a valid word (3–7 letters, in the garden dictionary) plants
   a flower on every tile it used. Scores: 3 letters +10, 4 letters +20,
   5 letters +40, 6+ letters +80. Valid words in a row build a combo bonus.
   **Harvest 10 flowers to win.**
4. **Bloom bonus:** 3 flowers in a row, column or diagonal bloom for **+50**.
5. **Weeds:** a weed sprouts on a random tile every 20 seconds. Spell a word
   beside a weed to pull it out, or use **Clear weed** (−15 points, 3 times
   per game). **6 weeds at once and the garden is lost.**
6. Every harvested word shows its one-line definition and joins the word bank.
   Progress autosaves in the browser; **Continue** on the title screen picks
   it back up.

## How the bounty requirements are covered

| Bounty requirement | Where it is |
|---|---|
| One small, complete, original word game | Word Garden: one mechanic (spell → harvest), end to end |
| Fresh twist on wordplay | Words grow flowers; flowers bloom in lines; weeds fight back |
| Rules, controls and twist shown in-game | Title screen + How to play modal, visible in screenshot 1 |
| Playable offline, no network | Static files only; verified: no external refs |
| Original art/sound, no AI images | CSS + emoji art, WebAudio bleeps |
| Fun & depth | Words × combos × bloom lines × weed clock — every pick matters |
| Source split by job (judge criterion 5) | `src/config.js`, `random.js`, `words.js`, `world.js`, `render.js`, `input.js`, `audio.js`, `shots.js`, `main.js` |

## Files

```
main.ts                  submission program (kit's, header updated)
serve.ts                 local static server (kit's)
vendor/makefun-game.ts   kit library, UNCHANGED (gate compares byte-for-byte)
LICENSE                  MIT (kit's)
shots.json               the 4 screenshot scenes
RULES.txt                bounty rules (kit's, for reference)
game/index.html          page + all CSS (11 KB)
game/src/config.js       tuning: scoring, weeds, target, palette
game/src/random.js       seeded RNG (mulberry32) for repeatable shots
game/src/words.js        offline dictionary: 664 words + definitions
game/src/world.js        state + rules: grid, words, flowers, weeds, save/load
game/src/render.js       DOM rendering of the garden, HUD, word bank, overlays
game/src/input.js        clicks, typing, buttons, keyboard shortcuts
game/src/audio.js        WebAudio sound effects, mute (remembered)
game/src/shots.js        deterministic staging for ?shot=start|play|word|win
game/src/main.js         boot, screens, weed clock, autosave, shot mode
screenshots/            4 real renders (1280×860 JPEG, each ≤256 KiB)
  1-start.jpg            title screen with the rules (cover)
  2-play.jpg             mid-game: flowers, a weed, a word half-spelled
  3-word.jpg             "TIE" spelled out, worth 10 points
  4-win.jpg              Garden complete! 12 flowers, 5 words
```

## Re-taking the screenshots

```sh
node serve.ts
# in another terminal, one per shot (needs Playwright Chromium):
npx playwright screenshot --browser chromium --viewport-size=1280,860 \
  --wait-for-timeout=1500 "http://localhost:8080/?shot=start&seed=1" screenshots/1-start.jpg
# repeat with play / word / win for 2-play.jpg, 3-word.jpg, 4-win.jpg
```

## Verify the submission package locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # or: bun main.ts
# exit 0 + out/dossier.json (cap 1.5 MB) means the gate caps pass
```

Verified 4 Dec 2026: dossier builds with both `bun` and `node`, exit 0;
all 9 source files appear in the dossier; index.html 11 KB (cap 1 MB);
screenshots 93–115 KB each (cap 256 KiB).

## How to submit (owner does this — needs the make.fun account)

1. Push this folder to a **public GitHub repo** with an MIT `LICENSE`
   (already included) at the repo root, `main.ts` at the root.
2. On make.fun, open the bounty — it is **free to enter, no entry fee**.
3. Submit the repo URL **plus the full AI session transcript** that built
   it (the transcript gate checks the session started after the bounty
   opened, 2026-12-03 04:00 UTC, and that the code matches the transcript).
4. Wait for the checks to pass; blind rounds publish ranks after each
   round cutoff. The final is Mon 7 Dec 04:00 WITA — a better entry can
   replace the current one before the deadline.

## Tested

- Node simulation: grid generation always
  yields 12+ findable words; harvest 3 words (score 70 → 425, flowers
  4 → 9, definitions shown); weed spawn + paid clear; save/load round-trip
  exact; win path (10 flowers) and lose path (6 weeds) both verified;
  Daily Puzzle grid identical for the same date.
- Real Chromium end-to-end: title → Daily Puzzle → click 2 words → type
  a word + Enter (score 425, 9 flowers) → weed sprouts after 21 s → Clear
  weed −15 → reload → Continue restores score 410 and 3 found words.
  Zero JS console errors (after adding an inline-SVG favicon).
- Balance: a game is typically won in 4–6 words; weeds start to matter
  after ~40 seconds of play.
