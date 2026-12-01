// Screen shake and the hit-stop that goes with it. The offset comes from the run's own seeded
// stream, so a shaken frame is still the same frame on every machine.

/** Decays the shake, and the freeze frames a heavy hit buys. */
export function updateCamera(game, dt) {
  if (game.shake.t > 0) {
    game.shake.t -= dt;
    game.shake.mag *= Math.max(0, 1 - 7 * dt);
    if (game.shake.t <= 0) game.shake.mag = 0;
  }
  game.flash = Math.max(0, game.flash - dt * 3.1);
  game.hitStop = Math.max(0, game.hitStop - dt);
}

/** How much of a step the simulation takes right now: a hit briefly slows the world down. */
export function timeScale(game) {
  return game.hitStop > 0 ? 0.26 : 1;
}

/** Shifts the context by the current shake; the caller restores. */
export function applyShake(ctx, game) {
  ctx.save();
  if (game.shake.mag > 0.2) {
    const a = game.rng.angle();
    ctx.translate(Math.cos(a) * game.shake.mag, Math.sin(a) * game.shake.mag);
  }
  return ctx;
}
