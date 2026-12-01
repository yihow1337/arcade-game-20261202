// The scoring rule, which is the reason to take risks: kills build a chain, the chain sets the
// multiplier, and a kill landed by a crushing anchor or by the live tether line pays extra. Stop
// killing for a breath and the whole chain drains away.

import { SCORING } from './config.js';
import { popup } from './particles.js';

/** Adds a link to the kill chain and refreshes its window. */
export function bumpChain(game) {
  game.chain += 1;
  game.chainTimer = SCORING.chainWindow;
  game.multiplier = Math.min(SCORING.maxMultiplier, 1 + Math.floor(game.chain / SCORING.chainPerStep));
  game.bestChain = Math.max(game.bestChain, game.chain);
}

/** Drains the chain window; when it runs out the multiplier falls back to one. */
export function decayChain(game, dt) {
  if (game.chainTimer <= 0) return;
  game.chainTimer -= dt;
  if (game.chainTimer <= 0) {
    game.chainTimer = 0;
    game.chain = 0;
    game.multiplier = 1;
  }
}

/** How much a kill of `foe` is worth right now, by how it was landed. */
export function killValue(game, foe, how) {
  const risk = how === 'crush' ? SCORING.crushBonus : how === 'tether' ? 1.3 : 1;
  return Math.round(foe.worth * game.multiplier * risk);
}

/** Pays a kill: chain, score, floating number. Returns the points added. */
export function awardKill(game, foe, how) {
  bumpChain(game);
  const points = killValue(game, foe, how);
  game.score += points;
  game.kills += 1;
  if (how === 'crush') game.stats.crushKills += 1;
  if (how === 'tether') game.stats.tetherKills += 1;
  popup(game, { x: foe.pos.x, y: foe.pos.y - foe.radius - 6 }, `+${points}`, {
    size: foe.kind === 'coil' ? 34 : 16 + Math.min(12, game.multiplier * 1.4),
    tone: how === 'graze' ? 'score' : how === 'tether' ? 'clear' : 'crush',
  });
  return points;
}

/** Small change for parrying a bolt with the anchor. */
export function awardParry(game, at) {
  const points = 25 * game.multiplier;
  game.score += points;
  popup(game, at, `+${points}`, { size: 13, tone: 'score', life: 0.7 });
  return points;
}

/** 0..1 — how much of the chain window is left, for the HUD meter. */
export function chainFraction(game) {
  return Math.max(0, Math.min(1, game.chainTimer / SCORING.chainWindow));
}
