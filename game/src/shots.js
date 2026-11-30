// The screenshot scenes behind ?shot=start|play|end. Each one stages a real state of
// the session — the title, the ring half settled and the night half deepened, the
// closing breathing cue — so the frame is what the game really looks like, and the same
// seed always gives the same frame.
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world, breath) {
  world.reset();
  if (name === 'play') {
    // Four faces settled, the night half deepened, the ring turned partway.
    for (let index = 0; index < 4; index += 1) {
      const tile = world.state.tiles[index];
      tile.face = tile.target;
      tile.locked = true;
      tile.spinTime = 1;
    }
    world.state.ringAngle = -0.5;
    world.state.dim = 0.5;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // The whole ring settled, the night at its deepest, mid-breath on the cue.
    for (const tile of world.state.tiles) {
      tile.face = tile.target;
      tile.locked = true;
      tile.spinTime = 1;
    }
    world.state.ringAngle = 0.3;
    world.state.dim = 1;
    breath.reset();
    breath.state.phase = 'in';
    breath.state.time = 2.4;
    return { screen: SCREEN_BREATH };
  }
  world.state.ringAngle = 0.4;
  return { screen: SCREEN_TITLE };
}
