// The puzzle itself: one ring of eight moon tiles around a hub moon. The ring drifts
// slowly on its own; the player drags it or nudges it with the arrow keys, and clicks a
// tile to turn its face one step through the moon's cycle. Each tile has a target face —
// its place in the cycle around the ring — and when a tile shows its target it settles:
// it glows gold, chimes softly, and can no longer turn. Settled tiles are the session's
// only progress: as they gather, the night deepens and the sound quiets.
import { DRIFT, PHASES, RING, STEP } from './config.js';
import { createRandom, randomInt } from './random.js';

/** The angle, in radians, of the centre of tile `index` on the ring. */
export function tileAngle(state, index) {
  return state.ringAngle + (index * 2 * Math.PI) / RING.slots;
}

/** The tile nearest the top of the ring, where the moonbeam falls. */
export function topTileIndex(state) {
  const top = -Math.PI / 2;
  let best = 0;
  let bestGap = Infinity;
  for (let index = 0; index < RING.slots; index += 1) {
    let gap = Math.abs(((tileAngle(state, index) - top + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (gap < bestGap) {
      bestGap = gap;
      best = index;
    }
  }
  return best;
}

/** How many tiles have settled. */
export function settledCount(state) {
  let count = 0;
  for (const tile of state.tiles) if (tile.locked) count += 1;
  return count;
}

/** The session's progress, 0 when nothing is settled, 1 when the ring is whole. */
export function progress(state) {
  return settledCount(state) / RING.slots;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const state = {
    ringAngle: 0,
    ringVelocity: 0,
    ringTarget: null,
    dragging: false,
    dim: 0,
    settleTimer: 0,
    tiles: [],
  };

  /** A fresh ring: every face one or more steps from its target, none settled. */
  function reset() {
    state.ringAngle = (random() - 0.5) * (Math.PI / 3);
    state.ringVelocity = 0;
    state.ringTarget = null;
    state.dim = 0;
    state.settleTimer = 0;
    state.tiles = [];
    for (let index = 0; index < RING.slots; index += 1) {
      const target = index;
      const face = (target + 1 + randomInt(random, PHASES - 2)) % PHASES;
      state.tiles.push({ face, target, locked: false, spin: 0, spinTime: 1 });
    }
  }

  /** Turn one tile's face a step forward; returns 'settled', 'turned' or null. */
  function turnTile(index) {
    const tile = state.tiles[index];
    if (!tile || tile.locked) return null;
    tile.face = (tile.face + 1) % PHASES;
    tile.spin = 1;
    tile.spinTime = 0;
    if (tile.face === tile.target) {
      tile.locked = true;
      return 'settled';
    }
    return 'turned';
  }

  /** Ease the ring so the named tile drifts up to the moonbeam. */
  function bringToTop(index) {
    const top = -Math.PI / 2;
    const now = tileAngle(state, index);
    let gap = ((top - now + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    state.ringTarget = state.ringAngle + gap;
  }

  /** A drag turns the ring directly; the ring keeps a little of the motion after. */
  function dragBy(deltaAngle) {
    state.ringAngle += deltaAngle;
    state.ringVelocity = deltaAngle / STEP;
    state.ringTarget = null;
  }

  function update(dt, screen) {
    // The ring drifts on its own while the player is not holding it, on the title
    // and play screens alike: the piece is always turning, gently.
    if (!state.dragging && screen !== 'breath' && screen !== 'night') {
      state.ringAngle += DRIFT * dt;
    }
    if (state.ringTarget !== null) {
      let gap = ((state.ringTarget - state.ringAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const step = Math.max(-0.9 * dt, Math.min(0.9 * dt, gap));
      state.ringAngle += step;
      if (Math.abs(gap) < 0.005) state.ringTarget = null;
    }
    if (state.dragging) {
      state.ringVelocity *= 0.9;
    } else if (Math.abs(state.ringVelocity) > 0.001) {
      state.ringAngle += state.ringVelocity * dt;
      state.ringVelocity *= Math.pow(0.02, dt);
    } else {
      state.ringVelocity = 0;
    }
    // The night deepens toward the settled share, never in a jump.
    const goal = progress(state);
    state.dim += (goal - state.dim) * Math.min(1, dt * 0.8);
    if (goal >= 1) state.settleTimer += dt;
    for (const tile of state.tiles) {
      if (tile.spinTime < 1) tile.spinTime = Math.min(1, tile.spinTime + dt / 0.4);
    }
  }

  reset();
  return { state, reset, turnTile, bringToTop, dragBy, update };
}
