// Sound, all of it made here: a soft low pad that hums under the session and a single
// quiet chime when a tile settles. Nothing is loaded from a file. The pad quiets as the
// night deepens, so the session ends almost silent. Audio starts only after the player's
// first gesture, as browsers require; before that every call is a no-op.
import { BREATH } from './config.js';

export function createSound() {
  let context = null;
  let master = null;
  let padGain = null;
  let progress = 0;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.05;
      master.connect(context.destination);
      startPad();
      return true;
    } catch {
      context = null;
      return false;
    }
  }

  /** Two low sines, slightly apart, breathing slowly through a lowpass: a hum, not a tune. */
  function startPad() {
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    padGain = context.createGain();
    padGain.gain.value = 0.5;
    padGain.connect(filter);
    filter.connect(master);
    for (const frequency of [174.61, 261.63]) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      voice.connect(padGain);
      voice.start();
    }
    const swell = context.createOscillator();
    swell.type = 'sine';
    swell.frequency.value = 1 / 9;
    const swellGain = context.createGain();
    swellGain.gain.value = 0.18;
    swell.connect(swellGain);
    swellGain.connect(padGain.gain);
    swell.start();
  }

  /** The pad's level follows the settled share: full at the start, a whisper at the end. */
  function setProgress(value) {
    progress = value;
    if (master) master.gain.setTargetAtTime(0.05 * (1 - value * 0.78), context.currentTime, 0.6);
  }

  /** One soft chime, lower and quieter as the night deepens. */
  function chime() {
    if (!context) return;
    try {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = 660;
      const gain = context.createGain();
      const level = 0.1 * (1 - progress * 0.55);
      gain.gain.setValueAtTime(level, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.6);
      voice.connect(gain);
      gain.connect(master);
      voice.start();
      voice.stop(context.currentTime + 1.7);
    } catch {
      // A chime that cannot play is a silence, never an error.
    }
  }

  /** A slow swell under one breath: up while breathing in, down while breathing out. */
  function breathSwell() {
    if (!context || !padGain) return;
    try {
      const now = context.currentTime;
      padGain.gain.cancelScheduledValues(now);
      padGain.gain.setValueAtTime(padGain.gain.value, now);
      padGain.gain.linearRampToValueAtTime(0.72, now + BREATH.inSeconds);
      padGain.gain.linearRampToValueAtTime(0.34, now + BREATH.inSeconds + BREATH.outSeconds);
    } catch {
      // As above: a swell that cannot play is a silence.
    }
  }

  return { ensure, setProgress, chime, breathSwell };
}
