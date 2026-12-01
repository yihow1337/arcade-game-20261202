// The swarm. Five kinds, each with one idea: Drifters crowd you, Shards charge in straight lines,
// Watchers orbit and shoot, Bulwarks are armoured against anything but a crushing anchor, and the
// Coil is the spindle boss that holds the fifth wave.

import { ARENA, TETHER } from './config.js';
import { add, clamp, distance, length, normalize, scale, sub, vec } from './geometry.js';
import { ring } from './particles.js';

export const KINDS = {
  drifter: { radius: 19, hp: 1, worth: 100, armour: false, speed: 196, name: 'DRIFTER' },
  shard: { radius: 17, hp: 1, worth: 165, armour: false, speed: 540, name: 'SHARD' },
  spinner: { radius: 22, hp: 2, worth: 245, armour: false, speed: 230, name: 'WATCHER' },
  bulwark: { radius: 31, hp: 3, worth: 430, armour: true, speed: 96, name: 'BULWARK' },
  coil: { radius: 58, hp: 26, worth: 2800, armour: true, speed: 78, name: 'COIL' },
};

/** Where an enemy enters: a point on the arena edge chosen by `lane` (0..1 around the perimeter). */
export function entryPoint(lane) {
  const pad = 26;
  const perimeter = (ARENA.w + ARENA.h) * 2;
  let t = (lane % 1) * perimeter;
  if (t < ARENA.w) return vec(ARENA.x + t, ARENA.y + pad);
  t -= ARENA.w;
  if (t < ARENA.h) return vec(ARENA.x + ARENA.w - pad, ARENA.y + t);
  t -= ARENA.h;
  if (t < ARENA.w) return vec(ARENA.x + ARENA.w - t, ARENA.y + ARENA.h - pad);
  t -= ARENA.w;
  return vec(ARENA.x + pad, ARENA.y + ARENA.h - t);
}

/** Puts one enemy on the board, warping in where `lane` says. */
export function spawnEnemy(game, kind, lane) {
  const where = kind === 'coil' ? vec(ARENA.x + ARENA.w / 2, ARENA.y + 150) : entryPoint(lane);
  return spawnEnemyAt(game, kind, where);
}

/** The same spawn, at a point of the caller's choosing. */
export function spawnEnemyAt(game, kind, pos) {
  const spec = KINDS[kind];
  const tier = Math.floor((game.wave - 1) / 5);
  const hp = kind === 'coil' ? spec.hp + tier * 8 : spec.hp;
  const enemy = {
    kind,
    pos,
    vel: vec(0, 0),
    hp,
    maxHp: hp,
    radius: spec.radius,
    worth: spec.worth,
    armour: spec.armour,
    spin: game.rng.angle(),
    wobble: game.rng.angle(),
    timer: game.rng.range(0, 1.4),
    charge: 0,
    windup: 0,
    warp: 0.45,
    flash: 0,
    hurt: 0,
  };
  game.enemies.push(enemy);
  ring(game, pos, { radius: spec.radius * 3.2, color: kind === 'coil' ? '#ff3b6b' : '#ffb02e', life: 0.45, width: 3 });
  return enemy;
}

/** Advances every enemy, and lets the shooters shoot. */
export function updateEnemies(game, dt) {
  const target = game.skiff.pos;
  for (const foe of game.enemies) {
    foe.spin += dt * (foe.kind === 'shard' ? 5.2 : foe.kind === 'coil' ? 0.9 : 2.1);
    foe.wobble += dt * 2.4;
    foe.flash = Math.max(0, foe.flash - dt * 4);
    foe.hurt = Math.max(0, foe.hurt - dt * 3);
    if (foe.warp > 0) {
      foe.warp -= dt;
      continue;
    }
    foe.timer += dt;
    const toPlayer = sub(target, foe.pos);
    const range = Math.max(1, length(toPlayer));
    const dir = scale(toPlayer, 1 / range);

    if (foe.kind === 'drifter') {
      const sway = vec(Math.cos(foe.wobble) * 0.38, Math.sin(foe.wobble * 1.3) * 0.38);
      foe.vel = add(foe.vel, scale(add(dir, sway), 290 * dt));
      capSpeed(foe, KINDS.drifter.speed);
    } else if (foe.kind === 'shard') {
      if (foe.timer > 1.25) {
        foe.timer = 0;
        foe.charge = 0.42;
        foe.lockDir = dir;
      }
      if (foe.charge > 0) {
        foe.charge -= dt;
        foe.vel = scale(foe.vel, Math.max(0, 1 - 7 * dt));
        if (foe.charge <= 0) foe.vel = scale(foe.lockDir ?? dir, KINDS.shard.speed);
      } else {
        foe.vel = scale(foe.vel, Math.max(0, 1 - 0.55 * dt));
      }
    } else if (foe.kind === 'spinner') {
      const wanted = 236;
      const radial = scale(dir, clamp((range - wanted) * 2.4, -210, 210));
      const orbit = scale(vec(-dir.y, dir.x), 212);
      foe.vel = add(scale(foe.vel, Math.max(0, 1 - 4 * dt)), scale(add(radial, orbit), 4 * dt));
      if (foe.timer > 1.7) {
        foe.timer = 0;
        fireBolt(game, foe, dir, 320);
      }
    } else if (foe.kind === 'bulwark') {
      foe.vel = add(scale(foe.vel, Math.max(0, 1 - 1.6 * dt)), scale(dir, 150 * dt));
      capSpeed(foe, KINDS.bulwark.speed);
    } else if (foe.kind === 'coil') {
      const wanted = 300;
      const radial = scale(dir, clamp((range - wanted) * 1.5, -120, 120));
      const orbit = scale(vec(-dir.y, dir.x), 110);
      foe.vel = add(scale(foe.vel, Math.max(0, 1 - 3 * dt)), scale(add(radial, orbit), 3 * dt));
      // The crown winds up for half a second before the burst, so the ring is never a surprise.
      foe.windup = clamp((foe.timer - 2) / 0.5, 0, 1);
      if (foe.timer > 2.5) {
        foe.timer = 0;
        foe.windup = 0;
        const spokes = 11;
        for (let i = 0; i < spokes; i++) {
          const a = foe.spin + (i / spokes) * Math.PI * 2;
          fireBolt(game, foe, vec(Math.cos(a), Math.sin(a)), 290);
        }
      }
      if (foe.timer > 1.2 && foe.timer < 1.2 + dt) spawnEnemy(game, 'drifter', game.rng.unit());
    }

    foe.pos = add(foe.pos, scale(foe.vel, dt));
    bounceInside(foe);
  }
}

function capSpeed(foe, max) {
  const speed = length(foe.vel);
  if (speed > max) foe.vel = scale(foe.vel, max / speed);
}

function bounceInside(foe) {
  const r = foe.radius;
  if (foe.pos.x < ARENA.x + r) {
    foe.pos.x = ARENA.x + r;
    foe.vel.x = Math.abs(foe.vel.x) * 0.8;
  } else if (foe.pos.x > ARENA.x + ARENA.w - r) {
    foe.pos.x = ARENA.x + ARENA.w - r;
    foe.vel.x = -Math.abs(foe.vel.x) * 0.8;
  }
  if (foe.pos.y < ARENA.y + r) {
    foe.pos.y = ARENA.y + r;
    foe.vel.y = Math.abs(foe.vel.y) * 0.8;
  } else if (foe.pos.y > ARENA.y + ARENA.h - r) {
    foe.pos.y = ARENA.y + ARENA.h - r;
    foe.vel.y = -Math.abs(foe.vel.y) * 0.8;
  }
}

function fireBolt(game, foe, dir, speed) {
  const aim = normalize(dir);
  game.bolts.push({
    pos: add(foe.pos, scale(aim, foe.radius + 8)),
    vel: scale(aim, speed),
    radius: 7,
    life: 5.2,
    spin: 0,
  });
}

/** Moves the enemy fire and drops what has left the arena or timed out. */
export function updateBolts(game, dt) {
  for (const bolt of game.bolts) {
    bolt.pos = add(bolt.pos, scale(bolt.vel, dt));
    bolt.spin += dt * 9;
    bolt.life -= dt;
    if (bolt.pos.x < ARENA.x || bolt.pos.x > ARENA.x + ARENA.w || bolt.pos.y < ARENA.y || bolt.pos.y > ARENA.y + ARENA.h) bolt.life = 0;
  }
  game.bolts = game.bolts.filter((bolt) => bolt.life > 0);
}

/** The nearest live enemy to `from`, or null — the autopilot and the HUD threat marker use it. */
export function nearestEnemy(game, from, skipWarping = true) {
  let best = null;
  let bestDist = Infinity;
  for (const foe of game.enemies) {
    if (skipWarping && foe.warp > 0) continue;
    const d = distance(from, foe.pos);
    if (d < bestDist) {
      bestDist = d;
      best = foe;
    }
  }
  return best;
}

/** How hard the anchor must be swinging to hurt `foe` at all. */
export function needsCrush(foe) {
  return foe.armour && foe.kind === 'bulwark';
}

/** The reach of the anchor's own strike against `foe`. */
export function hitRadius(foe) {
  return foe.radius + TETHER.anchorRadius * 0.9;
}
