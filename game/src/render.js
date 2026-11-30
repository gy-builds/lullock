// The painting: a dusk sky that deepens into night as tiles settle, stars that come
// out, a ring of moon tiles around a hub moon, and the screens that frame the session.
// Everything is drawn on one canvas; nothing is an image file.
import { BREATH, FIELD, FONT_BODY, FONT_TITLE, PALETTE, PHASE_LIT, RING } from './config.js';
import { createRandom } from './random.js';
import { settledCount, tileAngle, topTileIndex } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_NIGHT = 'night';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(first, second, t) {
  const a = parseInt(first.slice(1), 16);
  const b = parseInt(second.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r},${g},${bl})`;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

/**
 * The path of a moon's lit face: the bright limb on one side, the terminator curving
 * back on the other. `lit` is the lit share, 0 to 1; `waxing` puts the lit limb right.
 */
function moonPath(ctx, x, y, radius, lit, waxing) {
  const rx = radius * Math.abs(2 * lit - 1);
  const bulge = (lit > 0.5 ? -1 : 1) * (waxing ? 1 : -1);
  ctx.beginPath();
  ctx.arc(x, y, radius, -Math.PI / 2, Math.PI / 2, !waxing);
  if (bulge > 0) ctx.ellipse(x, y, rx, radius, 0, Math.PI / 2, -Math.PI / 2, true);
  else ctx.ellipse(x, y, rx, radius, 0, Math.PI / 2, (Math.PI * 3) / 2, false);
  ctx.closePath();
}

/** One moon face: a dark disc with its lit share painted on. */
function drawMoonFace(ctx, x, y, radius, phase, litColor, darkColor) {
  const lit = PHASE_LIT[phase];
  const waxing = phase <= 4;
  ctx.fillStyle = darkColor;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  if (lit > 0) {
    moonPath(ctx, x, y, radius, lit, waxing);
    ctx.fillStyle = litColor;
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(242, 231, 200, 0.35)';
  ctx.lineWidth = Math.max(1, radius * 0.04);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const starRandom = createRandom(7);
  const stars = [];
  for (let index = 0; index < 110; index += 1) {
    stars.push({
      x: starRandom() * FIELD.width,
      y: starRandom() * FIELD.height,
      radius: 0.6 + starRandom() * 1.4,
      twinkle: starRandom() * Math.PI * 2,
    });
  }

  function drawSky(dim) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mixColor(PALETTE.duskTop, PALETTE.nightTop, dim));
    gradient.addColorStop(1, mixColor(PALETTE.duskBottom, PALETTE.nightBottom, dim));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawStars(dim, time) {
    for (const star of stars) {
      const twinkle = 0.6 + 0.4 * Math.sin(time * 0.5 + star.twinkle);
      ctx.globalAlpha = (0.1 + 0.8 * dim) * twinkle;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTile(state, index, view, screen, time) {
    const tile = state.tiles[index];
    const angle = tileAngle(state, index);
    const x = view.cx + Math.cos(angle) * RING.radius * view.scale;
    const y = view.cy + Math.sin(angle) * RING.radius * view.scale;
    const radius = RING.tileRadius * view.scale;
    const isTop = screen === SCREEN_PLAY && index === topTileIndex(state);

    if (isTop) {
      const glow = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 2.1);
      glow.addColorStop(0, 'rgba(242, 231, 200, 0.20)');
      glow.addColorStop(1, 'rgba(242, 231, 200, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, radius * 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    const stone = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.35, radius * 0.2, x, y, radius);
    stone.addColorStop(0, mixColor(PALETTE.tile, '#565f8f', 0.5));
    stone.addColorStop(1, PALETTE.tileFace);
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    if (tile.locked) {
      ctx.save();
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 22 * view.scale;
      ctx.strokeStyle = PALETTE.tileLockedRim;
      ctx.lineWidth = 3.5 * view.scale;
      ctx.beginPath();
      ctx.arc(x, y, radius - 1.5 * view.scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = PALETTE.tileRim;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.5 * view.scale;
      ctx.beginPath();
      ctx.arc(x, y, radius - 1 * view.scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // The face turns with a short spin whenever it steps to a new phase.
    const spin = tile.spinTime < 1 ? (1 - easeOutCubic(tile.spinTime)) * (Math.PI / 2) : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    drawMoonFace(ctx, 0, 0, radius * 0.52, tile.face, PALETTE.moon, PALETTE.tileFace);
    ctx.restore();

    // Its small guide: the face this tile is turning toward, just outside the stone.
    const guideX = x + Math.cos(angle) * (radius + 20 * view.scale);
    const guideY = y + Math.sin(angle) * (radius + 20 * view.scale);
    drawMoonFace(ctx, guideX, guideY, 9.5 * view.scale, tile.target, tile.locked ? PALETTE.gold : 'rgba(232, 200, 120, 0.55)', PALETTE.tileFace);
  }

  function drawHub(state, view) {
    const x = view.cx;
    const y = view.cy;
    const radius = RING.hubRadius * view.scale * 0.92;
    // The hub moon waxes with the night: its lit share is the settled share.
    ctx.save();
    ctx.shadowColor = PALETTE.moonGlow;
    ctx.shadowBlur = 10 + 34 * state.dim;
    ctx.fillStyle = PALETTE.tileFace;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (state.dim > 0.01) {
      moonPath(ctx, x, y, radius, Math.min(1, state.dim), true);
      ctx.fillStyle = PALETTE.moon;
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(242, 231, 200, 0.4)';
    ctx.lineWidth = 1.5 * view.scale;
    ctx.beginPath();
    ctx.arc(x, y, radius + 6 * view.scale, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawRingScene(state, screen, time, view, ringAlpha) {
    ctx.save();
    ctx.globalAlpha = ringAlpha;
    ctx.strokeStyle = mixColor(PALETTE.ring, PALETTE.ringDim, state.dim);
    ctx.lineWidth = 2 * view.scale;
    ctx.globalAlpha = ringAlpha * 0.75;
    ctx.beginPath();
    ctx.arc(view.cx, view.cy, RING.radius * view.scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = ringAlpha;
    for (let index = 0; index < RING.slots; index += 1) drawTile(state, index, view, screen, time);
    drawHub(state, view);
    ctx.restore();
  }

  function drawPill(label, x, y, font) {
    ctx.font = font;
    const width = ctx.measureText(label).width + 56;
    const height = 46;
    roundRect(ctx, x - width / 2, y - height / 2, width, height, height / 2);
    ctx.fillStyle = 'rgba(232, 200, 120, 0.13)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
  }

  function drawTitle() {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `76px ${FONT_TITLE}`;
    ctx.fillText('Lullock', FIELD.width / 2, 118);
    ctx.restore();
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `23px ${FONT_BODY}`;
    ctx.fillText('a bedtime puzzle that dims you to sleep', FIELD.width / 2, 172);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT_BODY}`;
    ctx.fillText('Drag the ring to turn it · Click a tile to turn its face', FIELD.width / 2, 716);
    ctx.fillText('When a face matches its small guide, it settles — and the night deepens.', FIELD.width / 2, 740);
    drawPill('Begin', FIELD.width / 2, 772, `22px ${FONT_BODY}`);
  }

  function drawPlayHints(state) {
    const settled = settledCount(state);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let index = 0; index < RING.slots; index += 1) {
      const x = FIELD.width / 2 + (index - (RING.slots - 1) / 2) * 26;
      const y = 736;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      if (index < settled) {
        ctx.fillStyle = PALETTE.gold;
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.muted;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT_BODY}`;
    ctx.fillText('Drag the ring to turn it · Click a tile to turn its face · Match each face to its small guide', FIELD.width / 2, 770);
  }

  function drawBreath(breath) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.shadowColor = PALETTE.moonGlow;
    ctx.shadowBlur = 26;
    drawMoonFace(ctx, FIELD.width / 2, 128, 58, 4, PALETTE.moon, PALETTE.tileFace);
    ctx.restore();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `38px ${FONT_TITLE}`;
    ctx.fillText(breath.state.phase === 'in' ? 'Breathe in…' : 'Breathe out…', FIELD.width / 2, 268);
    const radius = 118 * breath.swell();
    const circle = ctx.createRadialGradient(FIELD.width / 2, 470, radius * 0.2, FIELD.width / 2, 470, radius);
    circle.addColorStop(0, 'rgba(242, 231, 200, 0.10)');
    circle.addColorStop(1, 'rgba(242, 231, 200, 0.02)');
    ctx.fillStyle = circle;
    ctx.beginPath();
    ctx.arc(FIELD.width / 2, 470, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldSoft;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(FIELD.width / 2, 470, radius, 0, Math.PI * 2);
    ctx.stroke();
    for (let index = 0; index < BREATH.count; index += 1) {
      const x = FIELD.width / 2 + (index - (BREATH.count - 1) / 2) * 30;
      ctx.beginPath();
      ctx.arc(x, 648, 6, 0, Math.PI * 2);
      if (index < breath.state.breath) {
        ctx.fillStyle = PALETTE.gold;
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.muted;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT_BODY}`;
    ctx.fillText('three slow breaths — in for four, out for six', FIELD.width / 2, 692);
  }

  function drawNight() {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.shadowColor = PALETTE.moonGlow;
    ctx.shadowBlur = 30;
    drawMoonFace(ctx, FIELD.width / 2, 150, 66, 4, PALETTE.moon, PALETTE.tileFace);
    ctx.restore();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `72px ${FONT_TITLE}`;
    ctx.fillText('Good night.', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `22px ${FONT_BODY}`;
    ctx.fillText('The moon is full. Sleep well.', FIELD.width / 2, 388);
    drawPill('Begin again', FIELD.width / 2, 470, `22px ${FONT_BODY}`);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT_BODY}`;
    ctx.fillText('Click Begin again, or press Space, to play once more.', FIELD.width / 2, 742);
  }

  function drawVignette(dim) {
    const gradient = ctx.createRadialGradient(
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.42,
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.78,
    );
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, `rgba(0, 0, 0, ${0.22 + 0.22 * dim})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  /** Paint one frame. `view` places the ring; `ringAlpha` fades it out for the closing screens. */
  function draw(state, screen, breath, time, view, ringAlpha) {
    drawSky(state.dim);
    drawStars(state.dim, time);
    if (ringAlpha > 0.01) drawRingScene(state, screen, time, view, ringAlpha);
    if (screen === SCREEN_TITLE) drawTitle();
    else if (screen === SCREEN_PLAY) drawPlayHints(state);
    else if (screen === SCREEN_BREATH) drawBreath(breath);
    else if (screen === SCREEN_NIGHT) drawNight();
    drawVignette(state.dim);
  }

  return { draw };
}
