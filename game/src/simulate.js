// One fixed step of the world, whoever is flying. The live loop and the screenshot director both
// call this and nothing else, which is why a seed and a step count name a frame exactly.

import { timeScale, updateCamera } from './camera.js';
import { resolveCombat } from './combat.js';
import { spawnEnemy, updateBolts, updateEnemies } from './enemies.js';
import { updateEffects } from './particles.js';
import { decayChain } from './score.js';
import { grantExtras } from './state.js';
import { updateSkiff } from './skiff.js';
import { updateTether } from './tether.js';
import { dueSpawns } from './waves.js';

/** Advances `game` by `dt` seconds under `intent`. Returns the events the step produced. */
export function stepGame(game, intent, dt) {
  game.events.length = 0;
  const scaled = dt * timeScale(game);
  updateCamera(game, dt);

  if (game.phase === 'over') {
    game.overTime += dt;
    game.time += dt;
    updateEffects(game, scaled);
    return game.events;
  }

  game.time += scaled;
  if (game.banner) {
    game.banner.t -= dt;
    if (game.banner.t <= 0) game.banner = null;
  }
  decayChain(game, scaled);

  for (const spawn of dueSpawns(game.spawner, scaled)) spawnEnemy(game, spawn.kind, spawn.lane);

  updateSkiff(game, intent, scaled);
  updateTether(game, intent, scaled);
  updateEnemies(game, scaled);
  updateBolts(game, scaled);
  resolveCombat(game, scaled);
  grantExtras(game);
  updateEffects(game, scaled);
  return game.events;
}
