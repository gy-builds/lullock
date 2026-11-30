// Every tuning number and colour in one place. The playfield is a fixed 1280x800 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The ring of moon tiles: eight slots around a hub moon. */
export const RING = {
  cx: 640,
  cy: 392,
  radius: 252,
  tileRadius: 63,
  slots: 8,
  hubRadius: 86,
};

/** How fast the ring drifts on its own, radians per second: slow enough to watch, never to chase. */
export const DRIFT = (1.4 * Math.PI) / 180;

/** How far one arrow-key press turns the ring, radians. */
export const KEY_TURN = (7 * Math.PI) / 180;

/** The eight moon faces, from new to full and back: the target order around the ring. */
export const PHASES = 8;
/** Lit share of each face, new (0) to full (1) and back. */
export const PHASE_LIT = [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25];
export const PHASE_NAMES = ['new', 'crescent', 'half', 'gibbous', 'full', 'gibbous', 'half', 'crescent'];

/** The closing breathing cue: three slow breaths, in for 4, out for 6. */
export const BREATH = { inSeconds: 4, outSeconds: 6, count: 3 };

/** Seconds of stillness after the last tile settles before the breathing cue begins. */
export const SETTLE_PAUSE = 1.6;

export const PALETTE = {
  duskTop: '#2b3358',
  duskBottom: '#191d38',
  nightTop: '#070a18',
  nightBottom: '#0b1026',
  star: '#e8ecff',
  moon: '#f2e7c8',
  moonGlow: '#e8c878',
  gold: '#e8c878',
  goldSoft: '#c9a86a',
  ring: '#4a5378',
  ringDim: '#2c3352',
  tile: '#3a4266',
  tileFace: '#2e3554',
  tileRim: '#6b76a3',
  tileLockedRim: '#e8c878',
  text: '#f2ead2',
  textDim: '#b9bdd4',
  muted: '#8b93b8',
  beam: '#f2e7c8',
};

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';
