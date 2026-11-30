// A small seeded generator (mulberry32), so one seed always shuffles the same way and
// screenshots stay reproducible. Nothing here needs real randomness.

/** A generator that returns a float in [0, 1) each call. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, count). */
export function randomInt(random, count) {
  return Math.floor(random() * count);
}
