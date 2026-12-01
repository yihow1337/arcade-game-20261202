// VOLTWHIP's look in one file: an indigo void, ice-blue for you, magenta for the thing you swing
// and hot amber for everything that wants you dead. Glow is drawn, never blurred: every neon mark
// is a wide dim pass under a thin bright one, which costs nothing and reads the same everywhere.

export const INK = {
  void0: '#05030f',
  void1: '#0b0724',
  void2: '#140c3a',
  grid: '#2a1d6b',
  gridLit: '#4b35b8',
  skiff: '#79f0ff',
  skiffHot: '#eaffff',
  anchor: '#ff4ddb',
  anchorHot: '#ffd9f6',
  tether: '#7cf6ff',
  foe: '#ffb02e',
  foeDeep: '#ff6a1f',
  dart: '#ff5f33',
  watcher: '#ffe14a',
  armour: '#9affc4',
  boss: '#ff3b6b',
  bolt: '#ff7a5c',
  hud: '#8fe9ff',
  hudDim: '#4a6fa8',
  score: '#ffffff',
  warn: '#ff5f8d',
  chain: '#ffe25a',
};

/** The threat palette: one colour per enemy kind, so a hue names what is about to hurt you. */
export function kindColour(kind) {
  if (kind === 'coil') return INK.boss;
  if (kind === 'bulwark') return INK.armour;
  if (kind === 'shard') return INK.dart;
  if (kind === 'spinner') return INK.watcher;
  return INK.foe;
}

/** The arena's backdrop wash, built once per canvas size. */
export function voidGradient(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, INK.void1);
  g.addColorStop(0.55, INK.void0);
  g.addColorStop(1, '#0a0526');
  return g;
}

/** A soft additive bloom disc — the one brush that makes the neon feel hot. */
export function bloom(ctx, x, y, radius, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(0.35, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Strokes whatever `path` draws twice: a wide dim halo, then the bright core. `path` takes the
 * context and lays down one sub-path.
 */
export function neonStroke(ctx, path, color, width, alpha = 1, halo = 3.4) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha * 0.13;
  ctx.lineWidth = width * halo;
  ctx.beginPath();
  path(ctx);
  ctx.stroke();
  ctx.globalAlpha = alpha * 0.3;
  ctx.lineWidth = width * 1.7;
  ctx.beginPath();
  path(ctx);
  ctx.stroke();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.beginPath();
  path(ctx);
  ctx.stroke();
  ctx.restore();
}

/** A filled neon shape: a dim fill under a bright outline. */
export function neonShape(ctx, path, fill, edge, width = 2.2, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.beginPath();
  path(ctx);
  ctx.fill();
  ctx.restore();
  neonStroke(ctx, path, edge, width, alpha);
}

/** `#rrggbb` at a given alpha, for the few places that need a translucent flat fill. */
export function fade(hex, alpha) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
