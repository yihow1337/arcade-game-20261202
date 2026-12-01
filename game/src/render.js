// One frame, in order: the arena under the shake, then the swarm, the tether, the skiff, the
// effects, the screen grade, the HUD (which never shakes), and whichever screen is up.

import { VIEW } from './config.js';
import { applyShake } from './camera.js';
import { drawArena, drawScreenGrade } from './arena.js';
import { drawEffects, drawFlash, drawPopups } from './particles.js';
import { drawBolts, drawEnemy, drawSkiff, drawTether } from './sprites.js';
import { drawHud } from './hud.js';
import { drawGameOver, drawPaused, drawTitle, drawWaveBanner } from './screens.js';

/** Draws the whole game into `ctx` for the state it is in right now. */
export function renderFrame(ctx, game) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);

  applyShake(ctx, game);
  drawArena(ctx, game);
  drawEffects(ctx, game);
  drawBolts(ctx, game);
  for (const foe of game.enemies) drawEnemy(ctx, game, foe);
  drawTether(ctx, game);
  drawSkiff(ctx, game);
  drawPopups(ctx, game);
  ctx.restore();

  drawFlash(ctx, game, VIEW.w, VIEW.h);
  drawScreenGrade(ctx);
  drawHud(ctx, game);

  if (game.phase === 'title') drawTitle(ctx, game);
  else if (game.phase === 'over') drawGameOver(ctx, game);
  else if (game.paused) drawPaused(ctx, game);
  else drawWaveBanner(ctx, game);
}
