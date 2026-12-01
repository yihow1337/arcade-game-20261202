// What each thing in the game sounds like, and the slow bass pulse that runs under a wave. The
// simulation only reports events; this file is the one that decides they are heard.

import { blip, noise, thump } from './audio.js';

/** Plays the sound for one simulation event. */
export function playEvent(audio, event) {
  switch (event.type) {
    case 'kill':
      blip(audio, { from: 760, to: 240, dur: 0.1, type: 'square', gain: 0.18 });
      noise(audio, { dur: 0.14, gain: 0.16, from: 2400, to: 500 });
      break;
    case 'crush':
      thump(audio, { freq: 120, dur: 0.26, gain: 0.34 });
      noise(audio, { dur: 0.26, gain: 0.26, from: 3600, to: 240, q: 0.8 });
      blip(audio, { from: 1250, to: 180, dur: 0.18, type: 'sawtooth', gain: 0.16 });
      break;
    case 'boss':
      thump(audio, { freq: 70, dur: 0.9, gain: 0.5 });
      noise(audio, { dur: 0.8, gain: 0.3, from: 4200, to: 120, q: 0.6 });
      for (let i = 0; i < 5; i++) blip(audio, { from: 900 - i * 120, to: 90, dur: 0.3, type: 'square', gain: 0.1, delay: i * 0.07 });
      break;
    case 'graze':
      blip(audio, { from: 320, to: 260, dur: 0.05, type: 'triangle', gain: 0.07 });
      break;
    case 'clank':
      blip(audio, { from: 220, to: 170, dur: 0.1, type: 'square', gain: 0.14 });
      noise(audio, { dur: 0.1, gain: 0.14, from: 900, to: 300, q: 4 });
      break;
    case 'parry':
      blip(audio, { from: 1500, to: 2400, dur: 0.07, type: 'triangle', gain: 0.12 });
      break;
    case 'dash':
      noise(audio, { dur: 0.16, gain: 0.14, from: 500, to: 2600, q: 1.6 });
      blip(audio, { from: 420, to: 1100, dur: 0.12, type: 'sine', gain: 0.1 });
      break;
    case 'hurt':
      thump(audio, { freq: 60, dur: 0.5, gain: 0.45 });
      blip(audio, { from: 420, to: 60, dur: 0.5, type: 'sawtooth', gain: 0.22 });
      break;
    case 'extra':
      for (let i = 0; i < 6; i++) blip(audio, { from: 523 * (1 + i * 0.25), to: 784 * (1 + i * 0.25), dur: 0.1, type: 'square', gain: 0.11, delay: i * 0.07 });
      break;
    case 'wave':
      for (let i = 0; i < 3; i++) blip(audio, { from: 440 * (1 + i * 0.5), to: 660 * (1 + i * 0.5), dur: 0.14, type: 'square', gain: 0.13, delay: i * 0.1 });
      break;
    case 'start':
      for (let i = 0; i < 4; i++) blip(audio, { from: 220 * (i + 1), to: 330 * (i + 1), dur: 0.12, type: 'square', gain: 0.12, delay: i * 0.08 });
      break;
    case 'over':
      for (let i = 0; i < 5; i++) blip(audio, { from: 300 - i * 40, to: 70, dur: 0.45, type: 'triangle', gain: 0.2, delay: i * 0.16 });
      break;
    default:
      break;
  }
}

const BASS = [55, 55, 73.42, 65.41];

/** The two-bar bass pulse under the action; its tempo climbs with the wave. */
export function pulseMusic(audio, game, clock) {
  const beat = Math.max(0.3, 0.52 - game.wave * 0.012);
  clock.next -= clock.dt;
  if (clock.next > 0) return;
  clock.next += beat;
  const step = clock.step++ % 8;
  const root = BASS[Math.floor(step / 2) % BASS.length] * (game.phase === 'over' ? 0.5 : 1);
  blip(audio, { from: root, to: root * 0.98, dur: beat * 0.8, type: 'triangle', gain: 0.1 });
  if (step % 2 === 1) noise(audio, { dur: 0.06, gain: 0.05, from: 6000, to: 3000, q: 2 });
  if (game.multiplier > 3 && step % 4 === 2) blip(audio, { from: root * 6, to: root * 8, dur: 0.1, type: 'square', gain: 0.05 });
}
