// The cabinet furniture: SCORE across the top, LIVES counted in the top-left corner, the WAVE
// number in the top-right, and along the bottom the credit, the kill chain and the anchor charge
// gauge. Everything here is drawn in the stroke font, so it reads the same at any size.

import { RUN, TETHER, VIEW } from './config.js';
import { INK, bloom, fade, neonShape, neonStroke } from './palette.js';
import { chainFraction } from './score.js';
import { dashReady } from './skiff.js';
import { drawText, measureText, padScore } from './text.js';

const BAR_H = 88;

/** Draws the whole HUD for the current frame. */
export function drawHud(ctx, game) {
  drawTopBar(ctx, game);
  drawScore(ctx, game);
  drawLives(ctx, game);
  drawWave(ctx, game);
  drawBottomBar(ctx, game);
}

function drawTopBar(ctx, game) {
  const panel = ctx.createLinearGradient(0, 0, 0, BAR_H);
  panel.addColorStop(0, 'rgba(10,6,34,0.95)');
  panel.addColorStop(1, 'rgba(10,6,34,0.55)');
  ctx.fillStyle = panel;
  ctx.fillRect(0, 0, VIEW.w, BAR_H);
  neonStroke(ctx, (c) => {
    c.moveTo(0, BAR_H);
    c.lineTo(VIEW.w, BAR_H);
  }, INK.skiff, 2, 0.8);
  if (game.multiplier > 1) bloom(ctx, VIEW.w / 2, BAR_H * 0.55, 240, INK.chain, 0.05 + game.multiplier * 0.016);
}

function drawScore(ctx, game) {
  drawText(ctx, 'SCORE', { x: VIEW.w / 2, y: 9, size: 13, color: INK.hudDim, align: 'center', tracking: 2.2, weight: 2 });
  drawText(ctx, padScore(game.score), {
    x: VIEW.w / 2,
    y: 26,
    size: 40,
    color: INK.score,
    align: 'center',
    weight: 5,
    tracking: 1.1,
    halo: 4.2,
  });
  const best = Math.max(game.best, game.score);
  drawText(ctx, `HI ${padScore(best)}`, { x: VIEW.w / 2, y: 72, size: 12, color: INK.hudDim, align: 'center', tracking: 1.8, weight: 1.8 });
}

function drawLives(ctx, game) {
  const x = 30;
  const low = game.lives <= 1;
  drawText(ctx, 'LIVES', { x, y: 14, size: 13, color: INK.hudDim, tracking: 2.2, weight: 2 });
  drawText(ctx, String(game.lives), { x, y: 36, size: 36, color: low ? INK.warn : INK.skiff, weight: 4.6 });
  const iconX = x + measureText(String(game.lives), 36) + 24;
  const shown = Math.max(RUN.lives, Math.min(RUN.maxLivesShown, game.lives));
  for (let i = 0; i < shown; i++) {
    const alive = i < game.lives;
    drawLifeIcon(ctx, iconX + i * 25, 54, alive ? (low ? INK.warn : INK.skiff) : INK.hudDim, alive ? 1 : 0.28);
  }
}

/** One spare skiff: the same delta the player flies, shrunk to a pip. */
function drawLifeIcon(ctx, x, y, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  neonShape(ctx, (c) => {
    c.moveTo(11, 0);
    c.lineTo(-6, 7.5);
    c.lineTo(-2.5, 0);
    c.lineTo(-6, -7.5);
    c.closePath();
  }, fade(INK.void2, 0.85 * alpha), color, 1.7, alpha);
  ctx.restore();
}

function drawWave(ctx, game) {
  const right = VIEW.w - 28;
  drawText(ctx, 'WAVE', { x: right, y: 11, size: 13, color: INK.hudDim, align: 'right', tracking: 2.2, weight: 2 });
  const label = String(game.wave).padStart(2, '0');
  drawText(ctx, label, { x: right, y: 28, size: 36, color: INK.chain, align: 'right', weight: 4.6 });
  const left = game.enemies.length + game.spawner.queue.length;
  drawText(ctx, `${game.waveName} . ${String(left).padStart(2, '0')} LEFT`, {
    x: right, y: 72, size: 12, color: INK.foe, align: 'right', tracking: 1.6, weight: 1.8,
  });
}

const FOOT = VIEW.h - 58;

function drawBottomBar(ctx, game) {
  const panel = ctx.createLinearGradient(0, FOOT, 0, VIEW.h);
  panel.addColorStop(0, 'rgba(10,6,34,0.6)');
  panel.addColorStop(1, 'rgba(10,6,34,0.95)');
  ctx.fillStyle = panel;
  ctx.fillRect(0, FOOT, VIEW.w, VIEW.h - FOOT);
  neonStroke(ctx, (c) => {
    c.moveTo(0, FOOT);
    c.lineTo(VIEW.w, FOOT);
  }, INK.skiff, 1.6, 0.6);

  drawText(ctx, 'CREDIT 01', { x: 30, y: FOOT + 9, size: 15, color: INK.chain, tracking: 1.8, weight: 2.2 });
  drawText(ctx, 'P PAUSE . M SOUND', {
    x: 30 + measureText('CREDIT 01', 15, 1.8) + 26,
    y: FOOT + 12,
    size: 11,
    color: INK.hudDim,
    tracking: 1.8,
    weight: 1.6,
  });

  // Blink readiness, under the credit.
  const ready = dashReady(game);
  drawText(ctx, 'BLINK', { x: 30, y: FOOT + 36, size: 12, color: ready >= 1 ? INK.skiff : INK.hudDim, tracking: 1.8, weight: 2 });
  const px = 30 + measureText('BLINK', 12, 1.8) + 14;
  neonStroke(ctx, (c) => {
    c.moveTo(px, FOOT + 42);
    c.lineTo(px + 54 * ready, FOOT + 42);
  }, ready >= 1 ? INK.skiffHot : INK.hudDim, 4, ready >= 1 ? 0.95 : 0.5);

  drawCharge(ctx, game);
  drawChain(ctx, game);
}

function drawCharge(ctx, game) {
  const w = 300;
  const x = VIEW.w / 2 - w / 2;
  const y = FOOT + 32;
  drawText(ctx, 'ANCHOR CHARGE', { x: VIEW.w / 2, y: FOOT + 9, size: 12, color: INK.hudDim, align: 'center', tracking: 2, weight: 1.8 });
  ctx.fillStyle = fade('#1a0d3a', 0.9);
  ctx.fillRect(x, y, w, 9);
  const charge = game.anchor.charge;
  const lit = w * charge;
  const hot = game.anchor.speed >= TETHER.crushSpeed;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const fill = ctx.createLinearGradient(x, 0, x + w, 0);
  fill.addColorStop(0, INK.tether);
  fill.addColorStop(0.6, INK.anchor);
  fill.addColorStop(1, '#ffffff');
  ctx.fillStyle = fill;
  ctx.globalAlpha = 0.95;
  ctx.fillRect(x, y, lit, 9);
  ctx.restore();
  neonStroke(ctx, (c) => c.rect(x, y, w, 9), hot ? '#ffffff' : INK.hudDim, 1.6, hot ? 1 : 0.6);
  // The crush line: past this mark the tether itself cuts.
  const mark = x + w * ((TETHER.crushSpeed - TETHER.grazeSpeed) / (TETHER.crushSpeed * 1.5 - TETHER.grazeSpeed));
  neonStroke(ctx, (c) => {
    c.moveTo(mark, y - 5);
    c.lineTo(mark, y + 14);
  }, INK.warn, 2, 0.9);
  drawText(ctx, hot ? 'LIVE WIRE' : `${Math.round(game.anchor.speed)}`, {
    x: x + w + 16,
    y: y - 3,
    size: 13,
    color: hot ? '#ffffff' : INK.hudDim,
    weight: 2.2,
    tracking: 1.4,
  });
}

function drawChain(ctx, game) {
  const right = VIEW.w - 30;
  const hot = game.multiplier > 1;
  const number = `X${game.multiplier}`;
  drawText(ctx, number, {
    x: right,
    y: FOOT + 14,
    size: 32,
    color: hot ? INK.chain : INK.hudDim,
    align: 'right',
    weight: 4.4,
  });
  const numberW = measureText(number, 32) + 20;
  const w = 128;
  const x = right - numberW - w;
  const by = FOOT + 32;
  drawText(ctx, 'KILL CHAIN', { x: right - numberW, y: FOOT + 10, size: 12, color: INK.hudDim, align: 'right', tracking: 2, weight: 2 });
  ctx.fillStyle = fade('#1a0d3a', 0.9);
  ctx.fillRect(x, by, w, 8);
  ctx.fillStyle = hot ? INK.chain : INK.hudDim;
  ctx.fillRect(x, by, w * chainFraction(game), 8);
  neonStroke(ctx, (c) => c.rect(x, by, w, 8), hot ? INK.chain : INK.hudDim, 1.4, 0.6);
  if (game.chain > 0) {
    drawText(ctx, `${game.chain} KILLS`, { x: x - 12, y: by - 4, size: 12, color: INK.hudDim, align: 'right', tracking: 1.6, weight: 1.8 });
  }
}
