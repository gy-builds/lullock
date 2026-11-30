# lullock

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/gy-builds/lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/gy-builds/lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a calm bedtime puzzle game: one slow rotating ring of moon tiles that settles, dims and quiets, closing on a short breathing cue. No score, no timer, no fail state — built to wind you down for sleep.

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 in desktop Chrome.

---

# Lullock — a bedtime puzzle that dims you to sleep

An original, complete, playable web app for desktop Chrome. No install, no
network, no score, no timer, no fail state and no fast action: one slow
rotating puzzle that winds you down.

## How a session goes

A ring of eight moon tiles turns at a gentle pace. Drag the ring (or use the
arrow keys) and click a tile to turn its face through the moon's cycle. Each
tile has a small guide face beside it: when a tile shows its guide face, it
settles with a soft glow and a quiet chime. As faces settle, the sky deepens
into night, the stars come out, and the sound quiets. When the whole ring is
settled, the session closes on a short breathing cue — three slow breaths, in
for four, out for six — and then: good night.

## How to open it

Serve `game/` with any static server and open `index.html`, for example:

```
node serve.ts
```

then open http://localhost:8080 in desktop Chrome. Play with mouse or
keyboard (arrow keys turn the ring, Space turns the face at the top or
confirms).

## Files

- `game/` — the app itself: `index.html` and its ES modules under `src/`
  (`world.js` the puzzle, `render.js` the painting, `input.js` drag and keys,
  `sound.js` the pad and chime, `breath.js` the closing cue, `shots.js` the
  screenshot scenes, `main.js` the loop). No libraries, no network requests.
- `screenshots/` — three renders of the app: the start, mid-session with the
  night half deepened, and the closing breathing cue. The first by name is
  the cover.
- `main.ts` — the hand-in program: it copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `LICENSE` — MIT.

## Screenshots

The three shots are staged by the app itself: open the game with
`?shot=start&seed=1`, `?shot=play&seed=1` or `?shot=end&seed=1` and the app
paints that scene and sets `window.__shotReady` when it is ready.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>
