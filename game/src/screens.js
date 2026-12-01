// The three screens drawn over the arena: the title (which plays itself behind the logo), the
// wave banner, and the game over that holds up the final score.

import { ARENA, VIEW } from './config.js';
import { INK, bloom, fade, neonStroke } from './palette.js';
import { drawText, measureText, padScore } from './text.js';

/** A dark wash over the playfield so overlaid type stays readable. */
function scrim(ctx, alpha) {
  ctx.fillStyle = fade('#060318', alpha);
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
}

/** The VOLTWHIP wordmark: a magenta ghost under an ice-white face. */
export function drawWordmark(ctx, x, y, size, pulse = 0) {
  const text = 'VOLTWHIP';
  const w = measureText(text, size, 1.35);
  bloom(ctx, x, y + size * 0.5, w * 0.62, INK.anchor, 0.3 + pulse * 0.1);
  drawText(ctx, text, { x: x + size * 0.055, y: y + size * 0.05, size, color: INK.anchor, align: 'center', tracking: 1.35, weight: size * 0.12, halo: 4.6 });
  drawText(ctx, text, { x, y, size, color: INK.tether, align: 'center', tracking: 1.35, weight: size * 0.115, halo: 4.2 });
  drawText(ctx, text, { x, y, size, color: '#ffffff', align: 'center', tracking: 1.35, weight: size * 0.05, halo: 2 });
  neonStroke(ctx, (c) => {
    c.moveTo(x - w / 2, y + size * 1.22);
    c.lineTo(x + w / 2, y + size * 1.22);
  }, INK.anchor, 2.4, 0.8);
}

const CONTROLS = [
  ['MOVE', 'W A S D'],
  ['AIM', 'MOUSE'],
  ['REEL IN', 'HOLD MOUSE'],
  ['BLINK', 'SPACE'],
];

/** The title screen, drawn over the attract run playing behind it. */
export function drawTitle(ctx, game) {
  // Only the bands the type sits in are darkened, so the fight behind the logo stays bright.
  band(ctx, ARENA.y, 186, 0.8);
  band(ctx, 536, ARENA.y + ARENA.h - 536, 0.76);

  drawWordmark(ctx, VIEW.w / 2, 108, 72, 0.5 + 0.5 * Math.sin(game.time * 2.2));
  drawText(ctx, 'SWING THE ANCHOR . CLEAR THE WAVE', {
    x: VIEW.w / 2, y: 212, size: 18, color: INK.skiffHot, align: 'center', tracking: 1.8, weight: 2.4,
  });
  drawText(ctx, 'THE FASTER IT FLIES THE HARDER IT HITS AND THE MORE IT PAYS', {
    x: VIEW.w / 2, y: 242, size: 13, color: INK.hud, align: 'center', tracking: 2, weight: 1.8,
  });

  // The controls, as one row of chips low on the screen, out of the action's way.
  const chipY = 598;
  const gap = 18;
  const sizes = CONTROLS.map(([what, how]) => measureText(what, 13, 2) + measureText(how, 19, 1.3) + 46);
  const total = sizes.reduce((a, b) => a + b, 0) + gap * (CONTROLS.length - 1);
  let x = VIEW.w / 2 - total / 2;
  CONTROLS.forEach(([what, how], i) => {
    const w = sizes[i];
    ctx.fillStyle = fade('#0b0726', 0.88);
    ctx.fillRect(x, chipY, w, 46);
    neonStroke(ctx, (c) => c.rect(x, chipY, w, 46), INK.gridLit, 1.6, 0.85);
    drawText(ctx, what, { x: x + 16, y: chipY + 9, size: 13, color: INK.hudDim, tracking: 2, weight: 2 });
    drawText(ctx, how, { x: x + 30 + measureText(what, 13, 2), y: chipY + 14, size: 19, color: INK.skiff, tracking: 1.3, weight: 2.6 });
    x += w + gap;
  });

  drawText(ctx, 'PAST THE RED MARK THE ANCHOR CRUSHES ARMOUR, THE LINE ITSELF CUTS, AND EVERY KILL PAYS 1.6X', {
    x: VIEW.w / 2, y: 514, size: 12, color: INK.hudDim, align: 'center', tracking: 1.8, weight: 1.8,
  });
  const blink = 0.78 + 0.22 * Math.sin(game.time * 5.2);
  drawText(ctx, 'PRESS ENTER OR CLICK TO START', {
    x: VIEW.w / 2, y: 552, size: 26, color: INK.chain, align: 'center', tracking: 1.5, weight: 3.4, alpha: blink,
  });
}

/** A soft horizontal darkening band across the arena, for type to sit on. */
function band(ctx, y, h, alpha) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, fade('#06031a', alpha));
  g.addColorStop(0.72, fade('#06031a', alpha * 0.82));
  g.addColorStop(1, 'rgba(6,3,26,0)');
  ctx.fillStyle = g;
  ctx.fillRect(ARENA.x, y, ARENA.w, h);
}

/** The pause card: the run is held, nothing is lost. */
export function drawPaused(ctx, game) {
  scrim(ctx, 0.66);
  drawText(ctx, 'PAUSED', {
    x: VIEW.w / 2, y: 268, size: 64, color: INK.skiffHot, align: 'center', weight: 7, tracking: 2, halo: 4,
  });
  drawText(ctx, 'PRESS P TO RESUME . M FOR SOUND', {
    x: VIEW.w / 2, y: 364, size: 18, color: INK.hud, align: 'center', weight: 2.4, tracking: 2,
    alpha: 0.7 + 0.3 * Math.sin(game.time * 4),
  });
}

/** The wave banner that rises at the start of every wave. */
export function drawWaveBanner(ctx, game) {
  const banner = game.banner;
  if (!banner || banner.t <= 0) return;
  const k = Math.min(1, banner.t / 0.45);
  const slide = (1 - Math.min(1, (2.1 - banner.t) / 0.3)) * 60;
  ctx.save();
  ctx.globalAlpha = k;
  drawText(ctx, banner.text, {
    x: VIEW.w / 2 + slide, y: 236, size: 66, color: INK.chain, align: 'center', weight: 7, tracking: 1.5, halo: 5,
  });
  drawText(ctx, banner.sub, {
    x: VIEW.w / 2 - slide, y: 324, size: 26, color: INK.foe, align: 'center', weight: 3, tracking: 2.4,
  });
  ctx.restore();
}

const STATS = [
  ['WAVE REACHED', (game) => String(game.wave).padStart(2, '0')],
  ['KILLS', (game) => String(game.kills).padStart(3, '0')],
  ['BEST CHAIN', (game) => `X${Math.min(9, 1 + Math.floor(game.bestChain / 3))}`],
  ['CRUSH KILLS', (game) => String(game.stats.crushKills).padStart(3, '0')],
];

/** Game over: the final score, what the run reached, and the way back in. */
export function drawGameOver(ctx, game) {
  scrim(ctx, 0.82);
  const rise = Math.min(1, game.overTime / 0.4);
  ctx.save();
  ctx.globalAlpha = rise;
  drawText(ctx, 'GAME OVER', {
    x: VIEW.w / 2, y: 128, size: 78, color: INK.warn, align: 'center', weight: 9, tracking: 1.6, halo: 5,
  });
  drawText(ctx, 'GAME OVER', {
    x: VIEW.w / 2, y: 128, size: 78, color: '#ffffff', align: 'center', weight: 3, tracking: 1.6, halo: 2,
  });

  drawText(ctx, 'FINAL SCORE', {
    x: VIEW.w / 2, y: 250, size: 20, color: INK.hud, align: 'center', tracking: 3, weight: 2.4,
  });
  bloom(ctx, VIEW.w / 2, 330, 330, INK.anchor, 0.2);
  drawText(ctx, padScore(game.score), {
    x: VIEW.w / 2, y: 288, size: 72, color: '#ffffff', align: 'center', weight: 8, tracking: 1.2, halo: 4.4,
  });

  const cols = STATS.length;
  const spread = 900;
  STATS.forEach(([label, read], i) => {
    const x = VIEW.w / 2 - spread / 2 + (spread / (cols - 1)) * i;
    drawText(ctx, label, { x, y: 422, size: 13, color: INK.hudDim, align: 'center', tracking: 2, weight: 1.8 });
    drawText(ctx, read(game), { x, y: 444, size: 34, color: INK.chain, align: 'center', weight: 4.4, tracking: 1.2 });
  });

  neonStroke(ctx, (c) => {
    c.moveTo(VIEW.w / 2 - 300, 512);
    c.lineTo(VIEW.w / 2 + 300, 512);
  }, INK.gridLit, 2, 0.7);
  const blink = 0.78 + 0.22 * Math.sin(game.time * 5.6);
  drawText(ctx, 'PRESS R OR CLICK TO PLAY AGAIN', {
    x: VIEW.w / 2, y: 548, size: 26, color: INK.skiffHot, align: 'center', weight: 3.4, tracking: 1.5, alpha: blink,
  });
  drawText(ctx, `HI SCORE ${padScore(Math.max(game.best, game.score))}`, {
    x: VIEW.w / 2, y: 606, size: 15, color: INK.hudDim, align: 'center', tracking: 2.2, weight: 2,
  });
  ctx.restore();
}
