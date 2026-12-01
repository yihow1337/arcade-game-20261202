// The run: one object holding everything a frame reads or writes, and the handful of transitions
// that move a run between its title screen, its waves and its game over.

import { ARENA, RUN, SCORING, TETHER, VIEW } from './config.js';
import { vec } from './geometry.js';
import { createRng } from './rng.js';
import { planWave } from './waves.js';

/** A fresh run at `seed`, parked on the title screen with the autopilot flying it. */
export function createGame(seed) {
  const game = {
    seed,
    rng: createRng(seed),
    phase: 'title',
    time: 0,
    attract: true,
    score: 0,
    best: 0,
    lives: RUN.lives,
    wave: 1,
    waveName: '',
    kills: 0,
    chain: 0,
    chainTimer: 0,
    multiplier: 1,
    bestChain: 0,
    paused: false,
    nextExtra: RUN.extraLifeAt,
    hitStop: 0,
    flash: 0,
    shake: { mag: 0, t: 0 },
    banner: null,
    overTime: 0,
    skiff: newSkiff(),
    anchor: newAnchor(),
    enemies: [],
    bolts: [],
    particles: [],
    popups: [],
    rings: [],
    spawner: { queue: [], timer: 0, left: 0 },
    stats: { crushKills: 0, tetherKills: 0 },
    // What happened this step, for the sound to read: the simulation itself stays silent so a
    // screenshot render can run it with no audio device at all.
    events: [],
  };
  beginWave(game, 1);
  return game;
}

function newSkiff() {
  return {
    pos: vec(VIEW.w / 2, ARENA.y + ARENA.h * 0.62),
    vel: vec(0, 0),
    aim: vec(VIEW.w / 2, ARENA.y + 120),
    facing: -Math.PI / 2,
    dash: 0,
    dashCd: 0,
    grace: 1.4,
    trail: [],
  };
}

function newAnchor() {
  const skiff = newSkiff();
  return {
    pos: vec(skiff.pos.x + TETHER.maxLength * 0.7, skiff.pos.y - 40),
    prev: vec(skiff.pos.x + TETHER.maxLength * 0.7, skiff.pos.y - 40),
    vel: vec(0, -620),
    length: TETHER.maxLength * 0.7,
    speed: 620,
    charge: 0,
    trail: [],
  };
}

/** Starts a real run: the player takes over, the board resets, wave 1 spawns. */
export function startRun(game) {
  game.attract = false;
  game.phase = 'play';
  game.paused = false;
  game.score = 0;
  game.lives = RUN.lives;
  game.kills = 0;
  game.chain = 0;
  game.chainTimer = 0;
  game.multiplier = 1;
  game.bestChain = 0;
  game.overTime = 0;
  game.nextExtra = RUN.extraLifeAt;
  game.enemies.length = 0;
  game.bolts.length = 0;
  game.popups.length = 0;
  game.stats = { crushKills: 0, tetherKills: 0 };
  game.skiff = newSkiff();
  game.anchor = newAnchor();
  beginWave(game, 1);
}

/** Pays an extra skiff every `RUN.extraLifeAt` points — the reason to keep the chain alive. */
export function grantExtras(game) {
  if (game.score < game.nextExtra) return;
  game.nextExtra += RUN.extraLifeAt;
  game.lives = Math.min(RUN.maxLivesShown, game.lives + 1);
  game.events.push({ type: 'extra' });
  game.popups.push({
    pos: vec(game.skiff.pos.x, game.skiff.pos.y - 62),
    text: 'EXTRA SKIFF',
    t: 2,
    life: 2,
    size: 24,
    tone: 'clear',
  });
}

/** Queues wave `n` and raises its banner. */
export function beginWave(game, n) {
  const plan = planWave(n, game.rng);
  game.wave = n;
  game.waveName = plan.name;
  game.spawner = { queue: plan.queue, timer: 0, left: plan.queue.length };
  game.banner = { text: `WAVE ${String(n).padStart(2, '0')}`, sub: plan.name, t: 2.1 };
}

/** The wave is clear: pay the bonus, raise the banner, queue the next one. */
export function clearWave(game) {
  const bonus = SCORING.waveClear * game.wave + SCORING.lifeBonus * game.lives;
  game.score += bonus;
  game.popups.push({
    pos: vec(game.skiff.pos.x, game.skiff.pos.y - 54),
    text: `WAVE CLEAR +${bonus}`,
    t: 1.9,
    life: 1.9,
    size: 22,
    tone: 'clear',
  });
  beginWave(game, game.wave + 1);
}

/** A hit: one life gone, the anchor reset, and either a fresh grace period or the end of the run. */
export function loseLife(game) {
  game.lives -= 1;
  game.chain = 0;
  game.multiplier = 1;
  game.chainTimer = 0;
  game.flash = 1;
  game.shake = { mag: 26, t: 0.5 };
  game.hitStop = 0.14;
  if (game.lives <= 0) {
    game.lives = 0;
    endRun(game);
    return;
  }
  game.skiff.grace = 2.2;
  game.skiff.vel = vec(0, 0);
  game.anchor.vel = vec(0, -500);
  game.anchor.speed = 500;
  game.anchor.charge = 0;
}

/** Game over: the board freezes, the final score stands. */
export function endRun(game) {
  game.phase = 'over';
  game.overTime = 0;
  game.best = Math.max(game.best, game.score);
  game.bolts.length = 0;
  game.anchor.charge = 0;
  game.anchor.speed = 0;
  if (game.attract) {
    game.phase = 'title';
    game.attract = true;
    startAttract(game);
  }
}

/** Resets the run the title screen plays behind its logo. */
export function startAttract(game) {
  game.attract = true;
  game.phase = 'title';
  game.score = 0;
  game.lives = RUN.lives;
  game.enemies.length = 0;
  game.bolts.length = 0;
  game.skiff = newSkiff();
  game.anchor = newAnchor();
  beginWave(game, 1);
}
