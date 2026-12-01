// Deterministic screenshot modes. `?shot=cover&seed=7` runs the real game under the autopilot at
// a fixed step, scores every frame for how well it shows the scene asked for, then replays the
// same seed to the best one and draws it. Two passes over the same seed give the same frame every
// time, on every machine: every still of this game is a render of this code path.

import { ARENA, STEP, TETHER } from './config.js';
import { createPilot } from './autopilot.js';
import { spawnEnemyAt } from './enemies.js';
import { stepGame } from './simulate.js';
import { beginWave, createGame, loseLife, startRun } from './state.js';

/** What each scene wants on the board, and what the frame score pays for. */
export const SCENES = {
  cover: { attract: true, wave: 4, maxWave: 6, limit: 104, lives: 3, centred: true, crowd: 7, dress: true },
  mid: { attract: false, wave: 3, maxWave: 4, limit: 96, lives: 2, crowd: 6, dress: true },
  late: { attract: false, wave: 5, limit: 140, lives: 1, boss: true, crowd: 4 },
  end: { attract: false, wave: 4, limit: 80, lives: 1, finish: true, crowd: 3 },
};

/** The clear band a cover's hero has to be in: the title screen leaves it open. */
const FRAME = { x0: 430, x1: 850, y0: 330, y1: 474 };

/** The scene and seed a query string asks for, or null for a normal game. */
export function parseShot(search) {
  const params = new URLSearchParams(search);
  const scene = params.get('shot');
  if (!scene || !SCENES[scene]) return null;
  const seed = Number.parseInt(params.get('seed') ?? '7', 10);
  return { scene, seed: Number.isFinite(seed) ? seed : 7 };
}

/** Stages `game` on the best frame its scene can find. */
export function stageShot(game, scene) {
  const spec = SCENES[scene];
  const steps = Math.floor(spec.limit / STEP);
  const best = search(game.seed, spec, steps);
  replay(game, spec, best);

  game.lives = spec.lives;
  game.banner = null;
  if (spec.finish) {
    game.lives = 1;
    loseLife(game);
    const idle = { move: { x: 0, y: 0 }, aim: game.skiff.pos, reel: false, dash: false, confirm: false };
    for (let i = 0; i < Math.floor(0.85 / STEP); i++) stepGame(game, idle, STEP);
  }
  return game;
}

/** Pass one: plays the run through and reports which step looked best. */
function search(seed, spec, steps) {
  const probe = createGame(seed);
  const pilot = createPilot();
  let bestStep = steps - 1;
  let bestScore = -Infinity;
  for (let i = 0; i < steps; i++) {
    advance(probe, pilot, spec, i, steps);
    const score = frameScore(probe, spec);
    if (score > bestScore) {
      bestScore = score;
      bestStep = i;
    }
  }
  return bestStep;
}

/** Pass two: the same seed, the same pilot, stopped on the frame pass one picked. */
function replay(game, spec, bestStep) {
  const pilot = createPilot();
  const steps = Math.floor(spec.limit / STEP);
  if (!spec.attract) startRun(game);
  for (let i = 0; i <= bestStep; i++) advance(game, pilot, spec, i, steps);
}

/** One staged step, identical in both passes: keep the run alive, then play it. */
function advance(game, pilot, spec, i, steps) {
  if (i === 0 && !spec.attract && game.attract) startRun(game);
  // The director keeps the demo alive: a staged board is the point, not the autopilot's skill.
  if (game.lives < 2) game.lives = 2;
  stepGame(game, pilot(game, STEP), STEP);
  if (game.phase === 'over') {
    game.phase = spec.attract ? 'title' : 'play';
    game.lives = 2;
    game.skiff.grace = 1.2;
  }
  if (game.wave < spec.wave && (i / steps > 0.4 || (game.enemies.length === 0 && game.spawner.queue.length === 0))) {
    beginWave(game, spec.wave);
  }
  if (spec.dress && i === Math.floor(steps * 0.62)) dressStage(game);
}

/**
 * Sets the cover's stage: the skiff in the band the title screen keeps clear, with a ring of the
 * wave's own kinds closing on it. It uses the game's own spawn, so the frame that follows is one
 * the game can really be in — the director only chooses when to look.
 */
function dressStage(game) {
  const cx = (FRAME.x0 + FRAME.x1) / 2;
  const cy = (FRAME.y0 + FRAME.y1) / 2;
  game.skiff.pos = { x: cx, y: cy };
  game.skiff.vel = { x: 0, y: 0 };
  game.skiff.grace = 0;
  const ring = ['drifter', 'shard', 'drifter', 'spinner', 'drifter', 'shard', 'bulwark', 'drifter', 'spinner', 'drifter'];
  ring.forEach((kind, i) => {
    const a = (i / ring.length) * Math.PI * 2 + 0.25;
    const radius = 240 + (i % 3) * 58;
    spawnEnemyAt(game, kind, { x: cx + Math.cos(a) * radius * 1.22, y: cy + Math.sin(a) * radius * 0.58 });
  });
}

/** How well this frame shows the scene: crowding, charge, chain, debris and a fresh payout. */
function frameScore(game, spec) {
  // A frame that cannot be the shot at all, ranked below every frame that can.
  const UNUSABLE = -1e6;
  if (game.banner || game.phase === 'over') return UNUSABLE;
  if (game.wave < spec.wave) return UNUSABLE;
  if (spec.maxWave && game.wave > spec.maxWave) return UNUSABLE;
  const live = game.enemies.filter((foe) => foe.warp <= 0);
  const near = live.filter((foe) => Math.hypot(foe.pos.x - game.skiff.pos.x, foe.pos.y - game.skiff.pos.y) < 330);
  const reach = Math.hypot(game.anchor.pos.x - game.skiff.pos.x, game.anchor.pos.y - game.skiff.pos.y);
  let score = 0;
  score += 26 * Math.min(near.length, spec.crowd);
  score -= near.length < 3 ? 50 * (3 - near.length) : 0;
  score += 5 * Math.min(live.length, 14);
  score += 130 * game.anchor.charge;
  // A whip reads best on a long line: the tether should be out, not wound in.
  score += 70 * Math.min(1, reach / TETHER.maxLength);
  score += 8 * game.multiplier;
  score += 0.25 * Math.min(game.particles.length, 140);
  score += game.popups.length > 0 ? 26 : 0;
  score += game.rings.length > 0 ? 16 : 0;
  score += 3 * Math.min(game.wave, 9);
  if (game.skiff.grace > 0) score -= 40;
  if (spec.boss) score += live.some((foe) => foe.kind === 'coil') ? 110 : -200;
  if (spec.centred) score += inFrame(game.skiff.pos) && inFrame(game.anchor.pos) ? 90 : -220;
  else score += insideArena(game.skiff.pos) ? 24 : -40;
  return score;
}

/** Is this point inside the band a cover keeps clear for the action? */
function inFrame(pos) {
  return pos.x > FRAME.x0 && pos.x < FRAME.x1 && pos.y > FRAME.y0 && pos.y < FRAME.y1;
}

/** Keeps an action shot's hero away from the arena's edges. */
function insideArena(pos) {
  return pos.x > ARENA.x + 180 && pos.x < ARENA.x + ARENA.w - 180 && pos.y > ARENA.y + 90 && pos.y < ARENA.y + ARENA.h - 90;
}
