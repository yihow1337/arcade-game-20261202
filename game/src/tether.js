// The whole game is in this file: a heavy anchor on an elastic-free tether. The mouse steers which
// way it swings, holding the mouse reels the tether in, and because the reel conserves angular
// momentum the anchor accelerates as the line shortens — which is also when it is nearest you.

import { ARENA, TETHER } from './config.js';
import { add, angleDelta, approach, clamp, dot, length, normalize, scale, sub, vec } from './geometry.js';

/** Advances the anchor one step: steer, drift, integrate, then satisfy the tether. */
export function updateTether(game, intent, dt) {
  const anchor = game.anchor;
  const skiff = game.skiff;

  const wanted = intent.reel ? TETHER.minLength : TETHER.maxLength;
  const rate = intent.reel ? TETHER.reelRate : TETHER.payRate;
  anchor.length = approach(anchor.length, wanted, rate, dt);

  const arm = sub(anchor.pos, skiff.pos);
  const armLen = Math.max(1, length(arm));
  const radial = scale(arm, 1 / armLen);
  const tangent = vec(-radial.y, radial.x);
  const aimArm = sub(intent.aim, skiff.pos);
  if (length(aimArm) > 10) {
    const turn = angleDelta(Math.atan2(arm.y, arm.x), Math.atan2(aimArm.y, aimArm.x));
    const push = clamp(turn / 0.85, -1, 1) * TETHER.steerAccel;
    anchor.vel = add(anchor.vel, scale(tangent, push * dt));
  }

  anchor.vel = scale(anchor.vel, Math.max(0, 1 - TETHER.anchorDrag * dt));
  anchor.prev = vec(anchor.pos.x, anchor.pos.y);
  anchor.pos = add(anchor.pos, scale(anchor.vel, dt));

  // The tether: the anchor may come closer than the line's length, never further. The constraint
  // is solved in the skiff's own frame, so flying the skiff about feeds the swing — that is where
  // the anchor's speed comes from.
  const after = sub(anchor.pos, skiff.pos);
  const dist = Math.max(1, length(after));
  if (dist > anchor.length) {
    const out = scale(after, 1 / dist);
    anchor.pos = add(skiff.pos, scale(out, anchor.length));
    const relative = sub(anchor.vel, skiff.vel);
    const along = dot(relative, out);
    let swing = sub(relative, scale(out, along));
    // Angular momentum: shortening the arm by a factor speeds the swing by it, capped per step so
    // a hard yank cannot blow up.
    swing = scale(swing, clamp(dist / anchor.length, 1, 1.07));
    // A taut line never goes dead: it keeps a floor of swing in the way it is already turning.
    const swingSpeed = length(swing);
    if (swingSpeed < TETHER.idleSwing) {
      const way = swingSpeed > 20 ? scale(swing, 1 / swingSpeed) : tangent;
      swing = add(swing, scale(way, (TETHER.idleSwing - swingSpeed) * Math.min(1, TETHER.swingDrive * dt)));
    }
    anchor.vel = add(skiff.vel, swing);
  }

  const speed = length(anchor.vel);
  if (speed > TETHER.maxSpeed) anchor.vel = scale(anchor.vel, TETHER.maxSpeed / speed);
  anchor.speed = Math.min(speed, TETHER.maxSpeed);
  anchor.charge = clamp((anchor.speed - TETHER.grazeSpeed) / (TETHER.crushSpeed * 1.5 - TETHER.grazeSpeed), 0, 1);

  keepInArena(anchor);

  anchor.trail.unshift({ x: anchor.pos.x, y: anchor.pos.y, life: 0.26 });
  if (anchor.trail.length > 30) anchor.trail.pop();
  for (const mark of anchor.trail) mark.life -= dt;
  while (anchor.trail.length > 0 && anchor.trail[anchor.trail.length - 1].life <= 0) anchor.trail.pop();
}

function keepInArena(anchor) {
  const r = TETHER.anchorRadius;
  const left = ARENA.x + r;
  const right = ARENA.x + ARENA.w - r;
  const top = ARENA.y + r;
  const bottom = ARENA.y + ARENA.h - r;
  if (anchor.pos.x < left) {
    anchor.pos.x = left;
    anchor.vel.x = Math.abs(anchor.vel.x) * 0.9;
  } else if (anchor.pos.x > right) {
    anchor.pos.x = right;
    anchor.vel.x = -Math.abs(anchor.vel.x) * 0.9;
  }
  if (anchor.pos.y < top) {
    anchor.pos.y = top;
    anchor.vel.y = Math.abs(anchor.vel.y) * 0.9;
  } else if (anchor.pos.y > bottom) {
    anchor.pos.y = bottom;
    anchor.vel.y = -Math.abs(anchor.vel.y) * 0.9;
  }
}

/** What a hit at `speed` does: a shove, a strike, or a crush that breaks armour. */
export function anchorTier(speed) {
  if (speed < TETHER.grazeSpeed) return 'graze';
  if (speed < TETHER.crushSpeed) return 'strike';
  return 'crush';
}

/** The damage an anchor hit at `speed` deals. */
export function anchorDamage(speed) {
  const tier = anchorTier(speed);
  return tier === 'graze' ? 0 : tier === 'strike' ? 1 : 3;
}

/** The live tether line, for drawing it and for cutting enemies that cross it. */
export function tetherLine(game) {
  return { a: game.skiff.pos, b: game.anchor.pos };
}
