// Keyboard and mouse, read once a frame into the same little intent record the attract-mode
// autopilot produces, so the simulation never knows who is flying.

import { VIEW } from './config.js';
import { clamp, normalize, vec } from './geometry.js';

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

/** Live keyboard and mouse state for `canvas`, with one-shot edges the frame can consume. */
export function createInput(canvas) {
  const held = new Set();
  const edges = new Set();
  const state = {
    pointer: vec(VIEW.w / 2, VIEW.h / 2),
    reeling: false,
    clicked: false,
    held,
    edges,
  };

  const toWorld = (event) => {
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) / Math.max(1, box.width)) * VIEW.w;
    const y = ((event.clientY - box.top) / Math.max(1, box.height)) * VIEW.h;
    state.pointer = vec(clamp(x, 0, VIEW.w), clamp(y, 0, VIEW.h));
  };

  addEventListener('keydown', (event) => {
    if (!event.repeat) edges.add(event.code);
    held.add(event.code);
    if (MOVE_KEYS[event.code] || event.code === 'Space') event.preventDefault();
  });
  addEventListener('keyup', (event) => held.delete(event.code));
  addEventListener('blur', () => {
    held.clear();
    state.reeling = false;
  });
  canvas.addEventListener('mousemove', toWorld);
  canvas.addEventListener('mousedown', (event) => {
    toWorld(event);
    event.preventDefault();
    if (event.button === 0) state.reeling = true;
    if (event.button === 2) edges.add('MouseRight');
    state.clicked = true;
  });
  addEventListener('mouseup', (event) => {
    if (event.button === 0) state.reeling = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return state;
}

/** The frame's intent: a move direction, an aim point, and the two buttons that matter. */
export function readIntent(input) {
  let mx = 0;
  let my = 0;
  for (const code of input.held) {
    const dir = MOVE_KEYS[code];
    if (dir) {
      mx += dir[0];
      my += dir[1];
    }
  }
  return {
    move: normalize(vec(mx, my)),
    aim: input.pointer,
    reel: input.reeling || input.held.has('ShiftLeft') || input.held.has('ShiftRight'),
    dash: input.edges.has('Space') || input.edges.has('MouseRight'),
    confirm: input.clicked || input.edges.has('Enter') || input.edges.has('KeyR') || input.edges.has('Space'),
  };
}

/** Clears the one-shot edges; the frame that read them is over. */
export function endFrame(input) {
  input.edges.clear();
  input.clicked = false;
}
