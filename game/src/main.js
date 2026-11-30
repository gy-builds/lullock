// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The session moves between four screens:
// title, play, breathing cue and good night.
//
// ?seed=N fixes the shuffle. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { FIELD, SETTLE_PAUSE, STEP } from './config.js';
import { createWorld, progress, settledCount, topTileIndex } from './world.js';
import { createBreath } from './breath.js';
import { createSound } from './sound.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

/** Where the ring sits on each screen: smaller and lower on the title, full on play. */
const VIEW_TARGETS = {
  [SCREEN_TITLE]: { scale: 0.68, cx: 640, cy: 452 },
  [SCREEN_PLAY]: { scale: 1, cx: 640, cy: 392 },
  [SCREEN_BREATH]: { scale: 1, cx: 640, cy: 392 },
  [SCREEN_NIGHT]: { scale: 1, cx: 640, cy: 392 },
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const breath = createBreath();
const sound = createSound();
const renderer = createRenderer(canvas);
const input = createInput(canvas, world);

let screen = SCREEN_TITLE;
let view = { ...VIEW_TARGETS[SCREEN_TITLE] };
let ringAlpha = 1;

function announce(message) {
  status.textContent = message;
}

/** Fit the 1280x800 playfield into the window without stretching it. */
function fit() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - FIELD.width * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - FIELD.height * scale) / 2)}px`;
}

window.addEventListener('resize', fit);
fit();

function easeView(dt) {
  const target = VIEW_TARGETS[screen];
  const k = Math.min(1, dt * 2.2);
  view.scale += (target.scale - view.scale) * k;
  view.cx += (target.cx - view.cx) * k;
  view.cy += (target.cy - view.cy) * k;
}

function easeRingAlpha(dt) {
  const target = screen === SCREEN_BREATH || screen === SCREEN_NIGHT ? 0 : 1;
  ringAlpha += (target - ringAlpha) * Math.min(1, dt * 1.8);
}

/** Turn one tile's face; a settled face chimes and deepens the night. */
function turnTile(index) {
  const result = world.turnTile(index);
  if (result === 'settled') {
    sound.chime();
    sound.setProgress(progress(world.state));
    announce(`A face settles. ${settledCount(world.state)} of 8 settled.`);
  } else if (result === 'turned') {
    world.bringToTop(index);
  }
}

function runShot(name) {
  const scene = stageShot(name, world, breath);
  screen = scene.screen;
  view = { ...VIEW_TARGETS[screen] };
  ringAlpha = screen === SCREEN_BREATH ? 0 : 1;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, breath, 0, view, ringAlpha);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const frameDt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.take();
    world.state.dragging = input.held();

    if (actions.rotate !== 0) {
      sound.ensure();
      world.dragBy(actions.rotate);
    }
    if (actions.confirmed || (actions.tapped && (screen === SCREEN_TITLE || screen === SCREEN_NIGHT))) {
      sound.ensure();
      if (screen === SCREEN_TITLE) {
        screen = SCREEN_PLAY;
        announce('Playing. Drag the ring, click a tile to turn its face.');
      } else if (screen === SCREEN_NIGHT) {
        world.reset();
        breath.reset();
        screen = SCREEN_PLAY;
        announce('Playing.');
      } else if (screen === SCREEN_PLAY) {
        turnTile(topTileIndex(world.state));
      }
    }
    if (actions.clicked >= 0 && screen === SCREEN_PLAY) {
      sound.ensure();
      turnTile(actions.clicked);
    }

    accumulator += frameDt;
    while (accumulator >= STEP) {
      world.update(STEP, screen);
      if (screen === SCREEN_BREATH) {
        const change = breath.update(STEP);
        if (change === 'in' || change === 'out') sound.breathSwell();
        if (change === 'done') {
          screen = SCREEN_NIGHT;
          announce('Good night.');
        }
      }
      accumulator -= STEP;
    }

    if (screen === SCREEN_PLAY && progress(world.state) >= 1 && world.state.settleTimer > SETTLE_PAUSE) {
      screen = SCREEN_BREATH;
      breath.reset();
      sound.breathSwell();
      announce('Breathe in…');
    }

    easeView(frameDt);
    easeRingAlpha(frameDt);
    renderer.draw(world.state, screen, breath, now / 1000, view, ringAlpha);
  }

  announce('Lullock. Press Space or click Begin to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// A test hook, inert unless the page opens with ?debug=1: it lets a local play test
// drive the world and read the screen without touching the game itself.
if (params.get('debug') === '1') {
  window.__lullock = { world, breath, get screen() { return screen; } };
}
