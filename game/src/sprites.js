// Every sprite in VOLTWHIP is a path drawn here: the skiff's delta, the four-spike anchor head,
// and one silhouette per enemy kind so the nearest threat is readable at a glance.

import { TETHER } from './config.js';
import { length } from './geometry.js';
import { INK, bloom, fade, kindColour, neonShape, neonStroke } from './palette.js';
import { drawText } from './text.js';

/** The player's skiff: a cyan delta with a hot core, a thruster flare and a shield when safe. */
export function drawSkiff(ctx, game) {
  const skiff = game.skiff;
  const { x, y } = skiff.pos;
  const a = skiff.facing;
  const r = 22;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < skiff.trail.length; i += 2) {
    const dot = skiff.trail[i];
    const k = Math.max(0, dot.life / 0.3);
    ctx.globalAlpha = k * 0.3;
    ctx.fillStyle = INK.skiff;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 7 * k, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const thrust = Math.min(1, length(skiff.vel) / 420);
  if (thrust > 0.05) {
    const flare = 16 + thrust * 30;
    neonStroke(ctx, (c) => {
      c.moveTo(x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7);
      c.lineTo(x - Math.cos(a) * (r * 0.7 + flare), y - Math.sin(a) * (r * 0.7 + flare));
    }, INK.skiffHot, 5, 0.65 * thrust);
  }

  bloom(ctx, x, y, 52, INK.skiff, 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const hull = (c) => {
    c.moveTo(r * 1.4, 0);
    c.lineTo(-r * 0.75, r * 0.9);
    c.lineTo(-r * 0.3, 0);
    c.lineTo(-r * 0.75, -r * 0.9);
    c.closePath();
  };
  neonShape(ctx, hull, fade('#07284a', 0.95), INK.skiff, 3.4);
  neonStroke(ctx, (c) => {
    c.moveTo(r * 0.5, 0);
    c.lineTo(-r * 0.1, r * 0.3);
    c.lineTo(-r * 0.1, -r * 0.3);
    c.closePath();
  }, INK.skiffHot, 2.2, 0.95);
  ctx.restore();

  if (game.skiff.grace > 0) {
    const pulse = 0.45 + 0.4 * Math.sin(game.time * 26);
    neonStroke(ctx, (c) => c.arc(x, y, r + 10, 0, Math.PI * 2), INK.skiffHot, 2, pulse * 0.8);
  } else {
    drawDangerRing(ctx, game, x, y, r);
  }
}

/**
 * A warning ring that closes as something gets within touching distance, with a tick pointing at
 * the nearest threat: every death should be one the player saw coming.
 */
function drawDangerRing(ctx, game, x, y, r) {
  let closest = null;
  let gap = Infinity;
  for (const foe of game.enemies) {
    if (foe.warp > 0) continue;
    const d = Math.hypot(foe.pos.x - x, foe.pos.y - y) - foe.radius;
    if (d < gap) {
      gap = d;
      closest = foe;
    }
  }
  for (const bolt of game.bolts) {
    const d = Math.hypot(bolt.pos.x - x, bolt.pos.y - y) - bolt.radius;
    if (d < gap) {
      gap = d;
      closest = bolt;
    }
  }
  if (!closest || gap > 82) return;
  const risk = 1 - Math.max(0, gap) / 82;
  const ring = r + 15 - risk * 7;
  const a = Math.atan2(closest.pos.y - y, closest.pos.x - x);
  const arc = 0.5 + risk * 0.5;
  neonStroke(ctx, (c) => c.arc(x, y, ring, a - arc, a + arc), INK.warn, 2 + risk * 2.4, 0.3 + risk * 0.7);
  neonStroke(ctx, (c) => {
    c.moveTo(x + Math.cos(a) * (ring + 4), y + Math.sin(a) * (ring + 4));
    c.lineTo(x + Math.cos(a) * (ring + 13), y + Math.sin(a) * (ring + 13));
  }, INK.warn, 3, 0.4 + risk * 0.6);
}

/** The tether, and the anchor head on the end of it. */
export function drawTether(ctx, game) {
  const { skiff, anchor } = game;
  const live = anchor.speed >= TETHER.crushSpeed;
  const charge = anchor.charge;

  const line = (c) => {
    c.moveTo(skiff.pos.x, skiff.pos.y);
    c.lineTo(anchor.pos.x, anchor.pos.y);
  };
  neonStroke(ctx, line, live ? INK.skiffHot : INK.tether, live ? 5 : 2.6, 0.7 + charge * 0.3, 2.4);

  if (live) {
    // A live line crackles: a zigzag along the tether, seeded by the run so it stays deterministic.
    const dx = anchor.pos.x - skiff.pos.x;
    const dy = anchor.pos.y - skiff.pos.y;
    const steps = 9;
    neonStroke(ctx, (c) => {
      c.moveTo(skiff.pos.x, skiff.pos.y);
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const off = game.rng.spread(9) * Math.sin(t * Math.PI);
        c.lineTo(skiff.pos.x + dx * t - dy * off * 0.02, skiff.pos.y + dy * t + dx * off * 0.02);
      }
      c.lineTo(anchor.pos.x, anchor.pos.y);
    }, '#ffffff', 1.6, 0.75);
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < anchor.trail.length; i += 1) {
    const mark = anchor.trail[i];
    const k = Math.max(0, mark.life / 0.26);
    ctx.globalAlpha = k * 0.2 * (0.4 + charge);
    ctx.fillStyle = INK.anchor;
    ctx.beginPath();
    ctx.arc(mark.x, mark.y, (TETHER.anchorRadius - 5) * k, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const { x, y } = anchor.pos;
  bloom(ctx, x, y, 34 + charge * 34, INK.anchor, 0.2 + charge * 0.16);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(game.time * (3 + charge * 16));
  const spikes = (c) => {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const r = TETHER.anchorRadius * (1.75 + charge * 0.5);
      c.moveTo(Math.cos(a) * TETHER.anchorRadius * 0.5, Math.sin(a) * TETHER.anchorRadius * 0.5);
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  };
  neonStroke(ctx, spikes, charge > 0.6 ? INK.anchorHot : INK.anchor, 4.4, 0.95);
  const core = (c) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const r = TETHER.anchorRadius;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
  };
  neonShape(ctx, core, fade('#3a0a2e', 0.95), INK.anchor, 2.8);
  neonStroke(ctx, (c) => c.arc(0, 0, TETHER.anchorRadius * 0.42, 0, Math.PI * 2), '#ffffff', 3, 0.85 + charge * 0.15);
  ctx.restore();
}

/** One enemy, by kind. */
export function drawEnemy(ctx, game, foe) {
  if (foe.warp > 0) {
    const k = 1 - foe.warp / 0.45;
    neonStroke(ctx, (c) => c.arc(foe.pos.x, foe.pos.y, foe.radius * (3 - k * 2), 0, Math.PI * 2), kindColour(foe.kind), 2.4, k);
    return;
  }
  const hot = foe.flash > 0.02;
  const edge = kindColour(foe.kind);
  const skin = hot ? '#ffffff' : edge;

  ctx.save();
  ctx.translate(foe.pos.x, foe.pos.y);
  if (foe.kind === 'drifter') {
    bloom(ctx, 0, 0, 34, INK.foeDeep, 0.22);
    ctx.rotate(foe.spin * 0.6);
    const body = (c) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = foe.radius * (1 + Math.sin(foe.wobble + i) * 0.08);
        if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
    };
    neonShape(ctx, body, fade('#2e1200', 0.95), skin, 3.2);
    neonStroke(ctx, (c) => {
      c.moveTo(0, -foe.radius * 0.5);
      c.lineTo(foe.radius * 0.45, foe.radius * 0.35);
      c.lineTo(-foe.radius * 0.45, foe.radius * 0.35);
      c.closePath();
    }, skin, 1.8, 0.8);
  } else if (foe.kind === 'shard') {
    const a = Math.atan2(foe.vel.y, foe.vel.x) || foe.spin;
    ctx.rotate(a);
    bloom(ctx, 0, 0, 30, INK.foeDeep, 0.26);
    const dart = (c) => {
      c.moveTo(foe.radius * 1.7, 0);
      c.lineTo(-foe.radius * 0.9, foe.radius * 0.95);
      c.lineTo(-foe.radius * 0.45, 0);
      c.lineTo(-foe.radius * 0.9, -foe.radius * 0.95);
      c.closePath();
    };
    neonShape(ctx, dart, fade('#381400', 0.95), skin, 3.2);
    if (foe.charge > 0) {
      neonStroke(ctx, (c) => {
        c.moveTo(foe.radius * 1.8, 0);
        c.lineTo(foe.radius * 1.8 + 90 * (1 - foe.charge / 0.42), 0);
      }, INK.warn, 2, 0.75);
    }
  } else if (foe.kind === 'spinner') {
    bloom(ctx, 0, 0, 40, INK.foeDeep, 0.24);
    neonStroke(ctx, (c) => c.arc(0, 0, foe.radius, 0, Math.PI * 2), skin, 3.4);
    ctx.save();
    ctx.rotate(foe.spin);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const r = foe.radius * 1.5;
      neonShape(ctx, (c) => c.arc(Math.cos(a) * r, Math.sin(a) * r, 4.6, 0, Math.PI * 2), skin, skin, 1.6);
    }
    ctx.restore();
    neonShape(ctx, (c) => c.arc(0, 0, foe.radius * 0.42, 0, Math.PI * 2), fade('#3a1400', 0.95), '#ffffff', 2);
  } else if (foe.kind === 'bulwark') {
    bloom(ctx, 0, 0, 56, INK.armour, 0.18);
    ctx.rotate(Math.PI / 4 + foe.spin * 0.15);
    const plate = (c) => c.rect(-foe.radius, -foe.radius, foe.radius * 2, foe.radius * 2);
    neonShape(ctx, plate, fade('#07301d', 0.92), skin, 3);
    const hp = foe.hp / foe.maxHp;
    for (let i = 0; i < 3; i++) {
      const lit = i < Math.ceil(hp * 3);
      neonStroke(ctx, (c) => {
        const y = -foe.radius * 0.5 + i * foe.radius * 0.5;
        c.moveTo(-foe.radius * 0.66, y);
        c.lineTo(foe.radius * 0.66, y);
      }, lit ? skin : INK.hudDim, 3.2, lit ? 0.9 : 0.3);
    }
  } else if (foe.kind === 'coil') {
    bloom(ctx, 0, 0, 120, INK.boss, 0.26);
    ctx.save();
    ctx.rotate(-foe.spin * 0.6);
    // The crown: long outer spikes that make the Coil read as the wave's boss at a glance.
    neonStroke(ctx, (c) => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const inner = foe.radius * 1.3;
        const outer = foe.radius * (i % 2 === 0 ? 1.95 : 1.58);
        c.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        c.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      }
    }, hot || foe.windup > 0.1 ? '#ffffff' : INK.bolt, 3.6 + (foe.windup ?? 0) * 3, 0.9);
    ctx.restore();
    if (foe.windup > 0.05) {
      neonStroke(ctx, (c) => c.arc(0, 0, foe.radius * (2.1 + foe.windup * 1.6), 0, Math.PI * 2), INK.bolt, 2 + foe.windup * 3, foe.windup * 0.8);
    }
    ctx.save();
    ctx.rotate(foe.spin);
    neonStroke(ctx, (c) => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        c.moveTo(Math.cos(a) * foe.radius * 0.55, Math.sin(a) * foe.radius * 0.55);
        c.lineTo(Math.cos(a) * foe.radius * 1.28, Math.sin(a) * foe.radius * 1.28);
      }
    }, skin, 5, 0.95);
    ctx.restore();
    ctx.save();
    ctx.rotate(-foe.spin * 1.7);
    neonStroke(ctx, (c) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = foe.radius * 0.95;
        if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
    }, skin, 3.4, 0.9);
    ctx.restore();
    neonShape(ctx, (c) => c.arc(0, 0, foe.radius * 0.46, 0, Math.PI * 2), fade('#3d0019', 0.95), '#ffffff', 3);
    ctx.restore();
    drawBossBar(ctx, foe);
    return;
  }
  ctx.restore();

  if (foe.maxHp > 1 && foe.kind !== 'coil') {
    const hp = foe.hp / foe.maxHp;
    neonStroke(ctx, (c) => {
      c.moveTo(foe.pos.x - foe.radius, foe.pos.y - foe.radius - 9);
      c.lineTo(foe.pos.x - foe.radius + foe.radius * 2 * hp, foe.pos.y - foe.radius - 9);
    }, edge, 3, 0.85);
  }
}

/** The Coil's own health arc and label, drawn over it. */
function drawBossBar(ctx, foe) {
  const hp = Math.max(0, foe.hp / foe.maxHp);
  const r = foe.radius + 38;
  neonStroke(ctx, (c) => c.arc(foe.pos.x, foe.pos.y, r, 0, Math.PI * 2), '#2a0a24', 7, 0.9, 1.2);
  neonStroke(ctx, (c) => c.arc(foe.pos.x, foe.pos.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hp), hp > 0.3 ? INK.boss : INK.warn, 6, 1);
  drawText(ctx, 'COIL', { x: foe.pos.x, y: foe.pos.y + r + 12, size: 17, color: INK.boss, align: 'center', weight: 2.6, tracking: 1.6 });
}

/** Enemy fire. */
export function drawBolts(ctx, game) {
  for (const bolt of game.bolts) {
    bloom(ctx, bolt.pos.x, bolt.pos.y, 22, INK.bolt, 0.4);
    ctx.save();
    ctx.translate(bolt.pos.x, bolt.pos.y);
    ctx.rotate(bolt.spin);
    neonShape(ctx, (c) => {
      c.moveTo(0, -bolt.radius);
      c.lineTo(bolt.radius, 0);
      c.lineTo(0, bolt.radius);
      c.lineTo(-bolt.radius, 0);
      c.closePath();
    }, fade('#4a1400', 0.9), INK.bolt, 2);
    ctx.restore();
  }
}
