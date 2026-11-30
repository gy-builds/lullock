// The closing breathing cue: three slow breaths, in for four seconds, out for six,
// paced by a circle that swells and shrinks. No numbers, no score — just the breath.
import { BREATH } from './config.js';

export function createBreath() {
  const state = { breath: 0, phase: 'in', time: 0, done: false };

  function reset() {
    state.breath = 0;
    state.phase = 'in';
    state.time = 0;
    state.done = false;
  }

  /** Advance the cue; returns 'in', 'out' or 'done' when the phase changes. */
  function update(dt) {
    if (state.done) return null;
    state.time += dt;
    const length = state.phase === 'in' ? BREATH.inSeconds : BREATH.outSeconds;
    if (state.time < length) return null;
    state.time = 0;
    if (state.phase === 'in') {
      state.phase = 'out';
      return 'out';
    }
    state.breath += 1;
    if (state.breath >= BREATH.count) {
      state.done = true;
      return 'done';
    }
    state.phase = 'in';
    return 'in';
  }

  /** How far through the current breath, 0 to 1. */
  function fraction() {
    const length = state.phase === 'in' ? BREATH.inSeconds : BREATH.outSeconds;
    return Math.min(1, state.time / length);
  }

  /** The circle's radius share: it swells as you breathe in, shrinks as you breathe out. */
  function swell() {
    const f = fraction();
    const eased = f * f * (3 - 2 * f);
    return state.phase === 'in' ? 0.62 + 0.38 * eased : 1 - 0.38 * eased;
  }

  return { state, reset, update, fraction, swell };
}
