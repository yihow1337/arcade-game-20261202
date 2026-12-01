// Every tuning number VOLTWHIP plays by, in one place: the arena box, the skiff, the tether and
// the scoring. The simulation runs at a fixed step so a seed plus a step count is a frame.

export const VIEW = { w: 1280, h: 720 };

/** The playfield box, inset to leave the HUD bar its room at the top. */
export const ARENA = { x: 36, y: 92, w: 1208, h: 566 };

export const STEP = 1 / 120;

export const SKIFF = {
  radius: 15,
  accel: 2450,
  drag: 2.9,
  maxSpeed: 560,
  dashSpeed: 1180,
  dashTime: 0.17,
  dashCooldown: 0.9,
  spawnGrace: 2.2,
};

export const TETHER = {
  minLength: 96,
  maxLength: 292,
  reelRate: 420,
  payRate: 320,
  anchorRadius: 19,
  anchorDrag: 0.16,
  steerAccel: 3400,
  // A taut line always keeps this much swing, eased in at `swingDrive` per second, so the anchor
  // never hangs dead off the skiff.
  idleSwing: 560,
  swingDrive: 2.2,
  maxSpeed: 2450,
  // Anchor speed gates: below `grazeSpeed` the anchor only shoves, above `crushSpeed` it shatters
  // armour and pays the risk bonus.
  grazeSpeed: 330,
  crushSpeed: 1150,
};

export const SCORING = {
  chainWindow: 2.6,
  chainPerStep: 3,
  maxMultiplier: 9,
  crushBonus: 1.6,
  waveClear: 450,
  lifeBonus: 150,
};

export const RUN = { lives: 3, maxLivesShown: 5, extraLifeAt: 25000 };
