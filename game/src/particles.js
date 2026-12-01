// Everything that exists only to be looked at: velocity-stretched sparks, expanding shock rings
// and the score numbers that float off a kill. Spawned here, stepped here, drawn here.

import { ARENA } from './config.js';
import { add, length, normalize, scale, vec } from './geometry.js';
import { INK, fade, neonStroke } from './palette.js';
import { drawText, measureText } from './text.js';

/** A spray of sparks from `pos`, optionally thrown along `dir`. */
export function burst(game, pos, options = {}) {
  const { count = 12, color = INK.foe, speed = 320, life = 0.42, size = 2.4, dir = null, spread = Math.PI * 2 } = options;
  const base = dir ? Math.atan2(dir.y, dir.x) : 0;
  for (let i = 0; i < count; i++) {
    const a = dir ? base + game.rng.spread(spread) : game.rng.angle();
    const v = speed * game.rng.range(0.35, 1.25);
    game.particles.push({
      pos: vec(pos.x, pos.y),
      vel: vec(Math.cos(a) * v, Math.sin(a) * v),
      life: life * game.rng.range(0.6, 1.3),
      age: 0,
      size: size * game.rng.range(0.7, 1.5),
      color,
      drag: 2.4,
    });
  }
}

/** Heavier debris: slow, long-lived chunks for a kill that mattered. */
export function debris(game, pos, color, count = 7) {
  for (let i = 0; i < count; i++) {
    const a = game.rng.angle();
    const v = game.rng.range(60, 300);
    game.particles.push({
      pos: vec(pos.x, pos.y),
      vel: vec(Math.cos(a) * v, Math.sin(a) * v),
      life: game.rng.range(0.5, 1.1),
      age: 0,
      size: game.rng.range(3, 6.5),
      color,
      drag: 1.1,
    });
  }
}

/** An expanding shock ring. */
export function ring(game, pos, options = {}) {
  const { radius = 80, color = INK.anchor, life = 0.4, width = 4 } = options;
  game.rings.push({ pos: vec(pos.x, pos.y), radius, color, life, age: 0, width });
}

/** A floating number or word above the action, nudged to stay inside the arena. */
export function popup(game, pos, text, options = {}) {
  const { size = 18, tone = 'score', life = 1.1 } = options;
  const x = Math.min(Math.max(pos.x, ARENA.x + 86), ARENA.x + ARENA.w - 86);
  let y = Math.max(pos.y, ARENA.y + 34);
  // Two payouts on the same spot would read as one smear: stack them instead.
  for (let guard = 0; guard < 6; guard++) {
    const clash = game.popups.find((p) => Math.abs(p.pos.x - x) < 210 && Math.abs(p.pos.y - y) < 30);
    if (!clash) break;
    y = clash.pos.y - 34;
  }
  game.popups.push({ pos: vec(x, y), text, size, tone, t: life, life });
}

/** Steps sparks, rings and popups, dropping the dead. */
export function updateEffects(game, dt) {
  for (const p of game.particles) {
    p.age += dt;
    p.vel = scale(p.vel, Math.max(0, 1 - p.drag * dt));
    p.pos = add(p.pos, scale(p.vel, dt));
  }
  game.particles = game.particles.filter((p) => p.age < p.life);

  for (const r of game.rings) {
    r.age += dt;
  }
  game.rings = game.rings.filter((r) => r.age < r.life);

  for (const p of game.popups) {
    p.t -= dt;
    p.pos = add(p.pos, vec(0, -34 * dt));
  }
  game.popups = game.popups.filter((p) => p.t > 0);
}

/** Sparks and rings, under the HUD. */
export function drawEffects(ctx, game) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of game.particles) {
    const k = 1 - p.age / p.life;
    const dir = length(p.vel) > 1 ? normalize(p.vel) : vec(1, 0);
    const tail = Math.min(26, length(p.vel) * 0.02);
    ctx.globalAlpha = Math.max(0, k);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.size * k;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.pos.x, p.pos.y);
    ctx.lineTo(p.pos.x - dir.x * tail, p.pos.y - dir.y * tail);
    ctx.stroke();
  }
  ctx.restore();

  for (const r of game.rings) {
    const k = r.age / r.life;
    const radius = r.radius * (0.25 + k * 0.9);
    neonStroke(ctx, (c) => c.arc(r.pos.x, r.pos.y, radius, 0, Math.PI * 2), r.color, r.width * (1 - k) + 0.6, Math.max(0, 1 - k) * 0.9);
  }
}

/** The floating score numbers, drawn above everything in the arena. */
export function drawPopups(ctx, game) {
  for (const p of game.popups) {
    const k = p.t / p.life;
    const color = p.tone === 'clear' ? INK.chain : p.tone === 'crush' ? INK.anchorHot : INK.skiffHot;
    const rise = (1 - k) * 8;
    // A dark chip behind the number, so a payout never drowns in the blast it came from.
    const w = measureText(p.text, p.size) + 18;
    ctx.fillStyle = fade('#06031a', Math.min(0.55, k * 0.7));
    ctx.fillRect(p.pos.x - w / 2, p.pos.y - rise - 6, w, p.size + 12);
    drawText(ctx, p.text, {
      x: p.pos.x,
      y: p.pos.y - rise,
      size: p.size * (0.85 + k * 0.25),
      color,
      align: 'center',
      alpha: Math.min(1, k * 1.8),
      weight: Math.max(1.8, p.size * 0.14),
    });
  }
}

/** A short white bloom over the whole view: a hit, a wave, a death. */
export function drawFlash(ctx, game, w, h) {
  if (game.flash <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = fade('#ff6ea8', Math.min(0.5, game.flash * 0.45));
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
