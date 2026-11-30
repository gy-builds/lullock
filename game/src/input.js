// Input: drag the ring to turn it, click a tile to turn its face, arrow keys nudge the
// ring, Space or Enter confirms. A short press that barely moves is a tap; a longer press
// that moves is a drag. The game reads what happened once a frame and forgets it.
import { FIELD, KEY_TURN, RING } from './config.js';
import { tileAngle } from './world.js';

/** The angle of a point around the ring's centre, in canvas coordinates. */
function angleOf(x, y) {
  return Math.atan2(y - RING.cy, x - RING.cx);
}

function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

export function createInput(canvas, world) {
  let rotate = 0;
  let clicked = -1;
  let tapped = false;
  let confirmed = false;
  let pointerAngle = null;
  let pointerDownAt = null;
  let moved = 0;

  function tileAt(x, y) {
    for (let index = 0; index < RING.slots; index += 1) {
      const angle = tileAngle(world.state, index);
      const tx = RING.cx + Math.cos(angle) * RING.radius;
      const ty = RING.cy + Math.sin(angle) * RING.radius;
      const gap = Math.hypot(x - tx, y - ty);
      if (gap <= RING.tileRadius + 12) return index;
    }
    return -1;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(canvas, event.clientX, event.clientY);
    pointerAngle = angleOf(point.x, point.y);
    pointerDownAt = { x: point.x, y: point.y, time: performance.now() };
    moved = 0;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (event) => {
    if (pointerAngle === null) return;
    const point = toLogical(canvas, event.clientX, event.clientY);
    moved = Math.max(moved, Math.hypot(point.x - pointerDownAt.x, point.y - pointerDownAt.y));
    const angle = angleOf(point.x, point.y);
    let delta = angle - pointerAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    // A slow hand: the ring never spins faster than a gentle turn, however fast the drag.
    delta = Math.max(-0.06, Math.min(0.06, delta));
    rotate += delta;
    pointerAngle = angle;
  });

  function endPointer(event) {
    if (pointerAngle === null) return;
    const point = toLogical(canvas, event.clientX, event.clientY);
    const held = performance.now() - pointerDownAt.time;
    if (moved < 9 && held < 450) {
      tapped = true;
      clicked = tileAt(point.x, point.y);
    }
    pointerAngle = null;
    pointerDownAt = null;
    canvas.classList.remove('dragging');
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      rotate -= KEY_TURN;
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      rotate += KEY_TURN;
      event.preventDefault();
    } else if (event.key === ' ' || event.key === 'Enter') {
      confirmed = true;
      event.preventDefault();
    }
  });

  /** What happened since the last frame; the numbers reset after each read. */
  function take() {
    const result = { rotate, clicked, tapped, confirmed };
    rotate = 0;
    clicked = -1;
    tapped = false;
    confirmed = false;
    return result;
  }

  /** Whether a pointer is held down right now (the ring is being dragged). */
  function held() {
    return pointerAngle !== null;
  }

  return { take, held };
}
