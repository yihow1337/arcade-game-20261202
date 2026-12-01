// Deterministic screenshot modes. `?shot=cover&seed=7` runs the real simulation under the
// autopilot, with fixed steps and a seeded stream, until the board matches the scene asked for,
// then draws exactly one frame. Every still of this game is a render of this code path.

import { STEP } from './config.js';
import { createPilot } from './bot.js';
import { stepGame } from './simulate.js';
import { beginWave, loseLife, startRun } from './state.js';

/**
 * Each scene says what board to wait for: a wave to reach, enemies on screen, how hot the anchor
 * must be, how long a chain, and the lives the shot should show.
 */
export const SCENES = {
  cover: { attract: true, wave: 3, foes: 9, charge: 0.9, chain: 4, near: 4, action: 36, limit: 190, lives: 3, centred: true },
  mid: { attract: false, wave: 3, foes: 9, charge: 0.84, chain: 5, near: 3, action: 24, limit: 120, lives: 2 },
  late: { attract: false, wave: 5, foes: 7, charge: 0.85, chain: 7, action: 20, limit: 150, lives: 1, boss: true },
  end: { attract: false, wave: 4, foes: 3, charge: 0.4, chain: 4, limit: 90, lives: 1, finish: true },
};

/** The scene and seed a query string asks for, or null for a normal game. */
export function parseShot(search) {
  const params = new URLSearchParams(search);
  const scene = params.get('shot');
  if (!scene || !SCENES[scene]) return null;
  const seed = Number.parseInt(params.get('seed') ?? '7', 10);
  return { scene, seed: Number.isFinite(seed) ? seed : 7 };
}

/** Runs `game` forward until the scene's board is up (or its time runs out). */
export function stageShot(game, scene) {
  const spec = SCENES[scene];
  const pilot = createPilot();
  if (!spec.attract) startRun(game);

  const steps = Math.floor(spec.limit / STEP);
  for (let i = 0; i < steps; i++) {
    stepGame(game, pilot(game, STEP), STEP);
    // The director keeps the run alive: a staged board is the point, not the autopilot's skill.
    if (game.phase === 'over' || game.lives < 1) {
      game.phase = spec.attract ? 'title' : 'play';
      game.lives = Math.max(game.lives, spec.lives + 1);
      game.skiff.grace = 1.2;
    }
    const through = i / steps;
    if (game.wave < spec.wave && (through > 0.45 || (game.enemies.length === 0 && game.spawner.queue.length === 0))) {
      beginWave(game, spec.wave);
    }
    // The longer it takes, the less the director insists: a shot always lands on a live board.
    if (through > 0.12 && matches(game, spec, Math.max(0, (through - 0.75) / 0.25))) break;
  }

  game.lives = spec.lives;
  game.banner = null;
  if (spec.finish) {
    game.lives = 1;
    loseLife(game);
    for (let i = 0; i < Math.floor(0.9 / STEP); i++) stepGame(game, { move: { x: 0, y: 0 }, aim: game.skiff.pos, reel: false, dash: false, confirm: false }, STEP);
  }
  return game;
}

/** Is this board the one the scene asked for? `slack` 0..1 loosens every count but the wave. */
function matches(game, spec, slack) {
  const live = game.enemies.filter((foe) => foe.warp <= 0);
  if (game.wave < spec.wave) return false;
  if (game.banner) return false;
  if (live.length < Math.ceil(spec.foes * (1 - slack * 0.6))) return false;
  if (game.anchor.charge < spec.charge * (1 - slack * 0.5)) return false;
  if (game.chain < Math.ceil(spec.chain * (1 - slack * 0.75))) return false;
  if (spec.boss && !live.some((foe) => foe.kind === 'coil')) return false;
  if (spec.action && game.particles.length < spec.action * (1 - slack)) return false;
  if (spec.near) {
    const close = live.filter((foe) => Math.hypot(foe.pos.x - game.skiff.pos.x, foe.pos.y - game.skiff.pos.y) < 320);
    if (close.length < Math.ceil(spec.near * (1 - slack * 0.7))) return false;
  }
  if (spec.centred && slack < 0.75 && !(inFrame(game.skiff.pos) && inFrame(game.anchor.pos))) return false;
  return true;
}

/** Keeps the hero of a cover shot in the clear band the title screen leaves it. */
function inFrame(pos) {
  return pos.x > 360 && pos.x < 920 && pos.y > 332 && pos.y < 476;
}
