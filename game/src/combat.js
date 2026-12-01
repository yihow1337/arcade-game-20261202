// Who hurts whom. The anchor head is swept from its last position so a 2,000 px/s whip cannot
// tunnel through a Drifter; above the crush speed the tether line itself goes live and cuts; and
// anything that touches the skiff while it is not shielded costs a life.

import { TETHER } from './config.js';
import { distance, normalize, scale, segmentHitsCircle, sub, sweptHit } from './geometry.js';
import { INK } from './palette.js';
import { KINDS, hitRadius, needsCrush } from './enemies.js';
import { burst, debris, popup, ring } from './particles.js';
import { awardKill, awardParry } from './score.js';
import { anchorDamage, anchorTier } from './tether.js';
import { isShielded } from './skiff.js';
import { clearWave, loseLife } from './state.js';

/** Runs every collision for one step, in the order a player reads them. */
export function resolveCombat(game, dt) {
  const anchor = game.anchor;
  const tier = anchorTier(anchor.speed);
  const live = anchor.speed >= TETHER.crushSpeed;

  for (const foe of game.enemies) {
    if (foe.warp > 0 || foe.dead) continue;
    foe.lineCd = Math.max(0, (foe.lineCd ?? 0) - dt);

    if (sweptHit(anchor.prev, anchor.pos, TETHER.anchorRadius, foe.pos, hitRadius(foe) - TETHER.anchorRadius * 0.9)) {
      strikeFoe(game, foe, tier, 'anchor');
    } else if (live && foe.lineCd <= 0 && !needsCrush(foe) && segmentHitsCircle(game.skiff.pos, anchor.pos, foe.pos, foe.radius + 5)) {
      foe.lineCd = 0.22;
      strikeFoe(game, foe, 'strike', 'tether');
    }

    if (!foe.dead && !isShielded(game) && distance(foe.pos, game.skiff.pos) < foe.radius + 13) {
      game.events.push({ type: 'hurt' });
      loseLife(game);
      if (!foe.armour) {
        foe.dead = true;
        burst(game, foe.pos, { count: 18, color: INK.foeDeep, speed: 380, life: 0.5 });
      } else {
        foe.vel = scale(normalize(sub(foe.pos, game.skiff.pos)), 260);
      }
    }
  }

  for (const bolt of game.bolts) {
    if (sweptHit(anchor.prev, anchor.pos, TETHER.anchorRadius + 4, bolt.pos, bolt.radius)) {
      bolt.life = 0;
      awardParry(game, bolt.pos);
      burst(game, bolt.pos, { count: 8, color: INK.anchorHot, speed: 260, life: 0.3, size: 2 });
      game.events.push({ type: 'parry' });
      continue;
    }
    if (!isShielded(game) && distance(bolt.pos, game.skiff.pos) < bolt.radius + 13) {
      bolt.life = 0;
      game.events.push({ type: 'hurt' });
      loseLife(game);
    }
  }

  game.enemies = game.enemies.filter((foe) => !foe.dead);
  if (game.phase !== 'over' && game.spawner.queue.length === 0 && game.enemies.length === 0) clearWave(game);
}

/** One blow against `foe`: armour clank, hit, or kill. */
function strikeFoe(game, foe, tier, source) {
  const anchor = game.anchor;
  if (tier === 'graze') {
    foe.vel = scale(normalize(sub(foe.pos, anchor.pos)), 230);
    foe.flash = 0.6;
    burst(game, foe.pos, { count: 4, color: INK.hudDim, speed: 160, life: 0.22, size: 1.8 });
    game.events.push({ type: 'graze' });
    return;
  }
  if (needsCrush(foe) && tier !== 'crush') {
    foe.flash = 1;
    foe.vel = scale(normalize(sub(foe.pos, anchor.pos)), 190);
    anchor.vel = scale(anchor.vel, 0.55);
    burst(game, foe.pos, { count: 10, color: INK.armour, speed: 300, life: 0.3, size: 2.2 });
    popup(game, foe.pos, 'ARMOUR', { size: 12, tone: 'score', life: 0.6 });
    game.events.push({ type: 'clank' });
    return;
  }

  const damage = source === 'tether' ? 1 : anchorDamage(anchor.speed);
  foe.hp -= damage;
  foe.flash = 1;
  foe.hurt = 1;
  game.hitStop = Math.max(game.hitStop, tier === 'crush' ? 0.07 : 0.035);
  game.shake = { mag: Math.max(game.shake.mag, tier === 'crush' ? 15 : 8), t: 0.22 };
  burst(game, foe.pos, {
    count: tier === 'crush' ? 16 : 9,
    color: foe.kind === 'coil' ? INK.boss : INK.foe,
    speed: tier === 'crush' ? 520 : 300,
    life: 0.38,
    dir: anchor.vel,
    spread: 1.5,
  });
  if (source === 'anchor') anchor.vel = scale(anchor.vel, foe.kind === 'coil' ? 0.82 : 0.95);

  if (foe.hp <= 0) killFoe(game, foe, tier === 'crush' ? 'crush' : source === 'tether' ? 'tether' : 'strike');
}

/** `foe` is gone: pay it, scatter it, and let a Bulwark leave two Drifters behind. */
function killFoe(game, foe, how) {
  foe.dead = true;
  const points = awardKill(game, foe, how);
  const colour = foe.kind === 'coil' ? INK.boss : foe.kind === 'bulwark' ? INK.armour : INK.foe;
  burst(game, foe.pos, { count: foe.kind === 'coil' ? 70 : 24, color: colour, speed: foe.kind === 'coil' ? 820 : 460, life: 0.6 });
  debris(game, foe.pos, colour, foe.kind === 'coil' ? 18 : 7);
  ring(game, foe.pos, { radius: foe.radius * (foe.kind === 'coil' ? 9 : 4.6), color: colour, life: foe.kind === 'coil' ? 0.8 : 0.42, width: 5 });
  game.flash = Math.max(game.flash, foe.kind === 'coil' ? 0.9 : how === 'crush' ? 0.3 : 0.14);
  game.shake = { mag: Math.max(game.shake.mag, foe.kind === 'coil' ? 34 : how === 'crush' ? 18 : 10), t: 0.3 };
  game.events.push({ type: foe.kind === 'coil' ? 'boss' : how === 'crush' ? 'crush' : 'kill', points });
  if (foe.kind === 'bulwark') {
    for (let i = 0; i < 2; i++) {
      const shard = {
        kind: 'drifter',
        pos: { x: foe.pos.x + game.rng.spread(28), y: foe.pos.y + game.rng.spread(28) },
        vel: { x: game.rng.spread(180), y: game.rng.spread(180) },
        hp: 1,
        maxHp: 1,
        radius: KINDS.drifter.radius,
        worth: KINDS.drifter.worth,
        armour: false,
        spin: game.rng.angle(),
        wobble: game.rng.angle(),
        timer: 0,
        charge: 0,
        warp: 0.2,
        flash: 0,
        hurt: 0,
      };
      game.enemies.push(shard);
    }
  }
}
