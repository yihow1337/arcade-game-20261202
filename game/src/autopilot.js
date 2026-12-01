// The autopilot. It produces the same intent record a player's hands do, so the title screen can
// play the real game behind its logo and the screenshot director can stage a real fight.

import { ARENA, TETHER } from './config.js';
import { nearestEnemy } from './enemies.js';
import { add, clamp, distance, length, normalize, scale, sub, vec } from './geometry.js';

/** A pilot with its own rhythm of reeling and paying out line. */
export function createPilot() {
  let cycle = 0;
  let orbit = 1;
  return function fly(game, dt) {
    cycle += dt;
    const skiff = game.skiff;
    const foe = nearestEnemy(game, skiff.pos) ?? nearestEnemy(game, game.anchor.pos, false);
    const centre = vec(ARENA.x + ARENA.w / 2, ARENA.y + ARENA.h / 2);
    if (cycle > 3.4) {
      cycle = 0;
      orbit = -orbit;
    }

    if (!foe) {
      const home = sub(centre, skiff.pos);
      return {
        move: length(home) > 60 ? normalize(home) : vec(0, 0),
        aim: add(skiff.pos, vec(Math.cos(game.time * 1.7) * 200, Math.sin(game.time * 1.7) * 200)),
        reel: game.anchor.speed < TETHER.crushSpeed,
        dash: false,
        confirm: false,
      };
    }

    const gap = distance(skiff.pos, foe.pos);
    const toFoe = normalize(sub(foe.pos, skiff.pos));
    const side = vec(-toFoe.y * orbit, toFoe.x * orbit);
    // Stand off inside a tether's length, circling: that is where a reeled anchor sweeps the target.
    const stand = clamp(TETHER.maxLength * 0.52, 110, 200);
    const radial = scale(toFoe, clamp((gap - stand) * 0.02, -1, 1));
    let move = add(radial, scale(side, 0.85));

    // Keep off the walls.
    const margin = 92;
    if (skiff.pos.x < ARENA.x + margin) move = add(move, vec(0.9, 0));
    if (skiff.pos.x > ARENA.x + ARENA.w - margin) move = add(move, vec(-0.9, 0));
    if (skiff.pos.y < ARENA.y + margin) move = add(move, vec(0, 0.9));
    if (skiff.pos.y > ARENA.y + ARENA.h - margin) move = add(move, vec(0, -0.9));

    const panic = gap < 74 && game.skiff.dashCd <= 0;
    const aim = panic ? sub(scale(skiff.pos, 2), foe.pos) : lead(game, foe);
    // Reel on a rhythm — spin the anchor up tight, then pay the line out to reach what is far.
    const beat = cycle % 1.5;
    const far = gap > TETHER.maxLength * 0.72;
    const reel = !panic && !far && (beat < 1 || game.anchor.speed < 760);
    return {
      move: normalize(move),
      aim,
      reel,
      dash: panic,
      confirm: false,
    };
  };
}

/** Where to point so the anchor arrives where the target is going. */
function lead(game, foe) {
  const travel = Math.max(0.08, distance(game.anchor.pos, foe.pos) / Math.max(400, game.anchor.speed));
  return add(foe.pos, scale(foe.vel, travel * 0.8));
}
