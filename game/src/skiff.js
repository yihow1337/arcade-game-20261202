// The player's craft: thrust under the movement keys, a short blink dash on space or right mouse,
// and a grace window after a hit. It never shoots — the anchor on the end of the tether does.

import { ARENA, SKIFF } from './config.js';
import { burst } from './particles.js';
import { INK } from './palette.js';
import { add, clamp, confine, length, normalize, scale, sub, vec } from './geometry.js';

/** Advances the skiff one step under `intent`. */
export function updateSkiff(game, intent, dt) {
  const skiff = game.skiff;
  const toAim = sub(intent.aim, skiff.pos);
  if (length(toAim) > 4) skiff.facing = Math.atan2(toAim.y, toAim.x);

  skiff.dash = Math.max(0, skiff.dash - dt);
  skiff.dashCd = Math.max(0, skiff.dashCd - dt);
  skiff.grace = Math.max(0, skiff.grace - dt);

  if (intent.dash && skiff.dashCd <= 0) {
    const dir = length(toAim) > 4 ? normalize(toAim) : vec(Math.cos(skiff.facing), Math.sin(skiff.facing));
    skiff.vel = scale(dir, SKIFF.dashSpeed);
    skiff.dash = SKIFF.dashTime;
    skiff.dashCd = SKIFF.dashCooldown;
    skiff.grace = Math.max(skiff.grace, SKIFF.dashTime + 0.08);
    game.anchor.vel = add(game.anchor.vel, scale(dir, 260));
    burst(game, skiff.pos, { count: 14, color: INK.skiff, speed: 340, life: 0.34, size: 2.6, dir: scale(dir, -1), spread: 0.9 });
    game.events.push({ type: 'dash' });
  }

  if (skiff.dash <= 0) {
    skiff.vel = add(skiff.vel, scale(intent.move, SKIFF.accel * dt));
    const drag = Math.max(0, 1 - SKIFF.drag * dt);
    skiff.vel = scale(skiff.vel, drag);
    const speed = length(skiff.vel);
    if (speed > SKIFF.maxSpeed) skiff.vel = scale(skiff.vel, SKIFF.maxSpeed / speed);
  }

  skiff.pos = add(skiff.pos, scale(skiff.vel, dt));
  confine(skiff, ARENA, SKIFF.radius, 0.25);

  skiff.trail.unshift({ x: skiff.pos.x, y: skiff.pos.y, life: 0.3 });
  if (skiff.trail.length > 22) skiff.trail.pop();
  for (const dot of skiff.trail) dot.life -= dt;
  while (skiff.trail.length > 0 && skiff.trail[skiff.trail.length - 1].life <= 0) skiff.trail.pop();
}

/** 0..1 — how much of the dash cooldown has come back, for the HUD pip. */
export function dashReady(game) {
  return clamp(1 - game.skiff.dashCd / SKIFF.dashCooldown, 0, 1);
}

/** Is the skiff currently untouchable (fresh spawn, or mid-blink)? */
export function isShielded(game) {
  return game.skiff.grace > 0 || game.skiff.dash > 0;
}
