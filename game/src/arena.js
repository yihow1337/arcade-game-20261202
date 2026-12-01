// The playfield behind the action: an indigo void, a lit grid that pulses with the anchor, the
// bracketed arena frame and the vignette that keeps the eye in the middle.

import { ARENA, VIEW } from './config.js';
import { INK, fade, neonStroke, voidGradient } from './palette.js';

const CELL = 56;

/** Fills the whole view and draws the arena floor and frame. */
export function drawArena(ctx, game) {
  ctx.fillStyle = voidGradient(ctx, VIEW.w, VIEW.h);
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const glow = 0.1 + game.anchor.charge * 0.22;
  const sweep = (game.time * 0.12) % 1;

  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.clip();

  const core = ctx.createRadialGradient(VIEW.w / 2, ARENA.y + ARENA.h / 2, 20, VIEW.w / 2, ARENA.y + ARENA.h / 2, ARENA.w * 0.6);
  core.addColorStop(0, fade(INK.gridLit, 0.2 + glow));
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  ctx.lineWidth = 1;
  for (let x = ARENA.x; x <= ARENA.x + ARENA.w; x += CELL) {
    const k = Math.abs(((x - ARENA.x) / ARENA.w - sweep + 1) % 1 - 0.5);
    ctx.strokeStyle = fade(INK.grid, 0.3 + (0.5 - k) * 0.5);
    ctx.beginPath();
    ctx.moveTo(x, ARENA.y);
    ctx.lineTo(x, ARENA.y + ARENA.h);
    ctx.stroke();
  }
  for (let y = ARENA.y; y <= ARENA.y + ARENA.h; y += CELL) {
    ctx.strokeStyle = fade(INK.grid, 0.3);
    ctx.beginPath();
    ctx.moveTo(ARENA.x, y);
    ctx.lineTo(ARENA.x + ARENA.w, y);
    ctx.stroke();
  }

  drawFloorRings(ctx, game);
  drawDust(ctx, game);

  // The skiff lights the floor it flies over.
  const lamp = ctx.createRadialGradient(game.skiff.pos.x, game.skiff.pos.y, 10, game.skiff.pos.x, game.skiff.pos.y, 210);
  lamp.addColorStop(0, fade(INK.skiff, 0.1));
  lamp.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.restore();

  neonStroke(ctx, (c) => c.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h), INK.gridLit, 2, 0.75);
  drawCorners(ctx);
}

/** The painted floor of the cabinet: concentric rings and spokes under everything. */
function drawFloorRings(ctx, game) {
  const cx = ARENA.x + ARENA.w / 2;
  const cy = ARENA.y + ARENA.h / 2;
  const beat = 0.5 + 0.12 * Math.sin(game.time * 1.3) + game.anchor.charge * 0.3;
  for (let i = 0; i < 3; i++) {
    const radius = 120 + i * 108;
    ctx.strokeStyle = fade(INK.gridLit, beat * (0.6 - i * 0.14));
    ctx.lineWidth = i === 0 ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = fade(INK.gridLit, beat * 0.34);
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + game.time * 0.06;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 124, cy + Math.sin(a) * 124);
    ctx.lineTo(cx + Math.cos(a) * 332, cy + Math.sin(a) * 332);
    ctx.stroke();
  }
}

/** Slow motes drifting across the floor: depth, from a closed form so it costs no state. */
function drawDust(ctx, game) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 64; i++) {
    const seed = i * 12.9898;
    const speed = 7 + (i % 7) * 3.4;
    const x = ARENA.x + ((Math.sin(seed) * 0.5 + 0.5) * ARENA.w + game.time * speed) % ARENA.w;
    const y = ARENA.y + (Math.cos(seed * 1.7) * 0.5 + 0.5) * ARENA.h;
    const size = 1 + (i % 3) * 0.8;
    ctx.globalAlpha = 0.1 + (i % 5) * 0.035;
    ctx.fillStyle = i % 4 === 0 ? INK.anchor : INK.skiff;
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
}

function drawCorners(ctx) {
  const arm = 46;
  const corners = [
    [ARENA.x, ARENA.y, 1, 1],
    [ARENA.x + ARENA.w, ARENA.y, -1, 1],
    [ARENA.x, ARENA.y + ARENA.h, 1, -1],
    [ARENA.x + ARENA.w, ARENA.y + ARENA.h, -1, -1],
  ];
  for (const [x, y, sx, sy] of corners) {
    neonStroke(ctx, (c) => {
      c.moveTo(x + sx * arm, y);
      c.lineTo(x, y);
      c.lineTo(x, y + sy * arm);
    }, INK.skiff, 3.4, 0.8);
  }
}

/** The vignette and scanlines, drawn last over everything. */
export function drawScreenGrade(ctx) {
  const vignette = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.34, VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.95);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#000000';
  for (let y = 0; y < VIEW.h; y += 3) ctx.fillRect(0, y, VIEW.w, 1);
  ctx.restore();
}
