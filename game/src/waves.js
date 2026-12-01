// How the pressure escalates. Each wave is a named spawn script — a list of {kind, at, lane} the
// spawner feeds in over time — and every fifth wave sends a Coil, the armoured spindle boss.

const NAMES = [
  'DRIFT BLOOM',
  'SHARD RAIN',
  'SPIRAL WATCH',
  'IRON CHOIR',
  'COIL PRIME',
  'SHARD STORM',
  'WATCH PARADE',
  'IRON LATTICE',
  'SPLIT CHOIR',
  'COIL ASCENT',
];

const BOSS_EVERY = 5;

/** Is this wave a boss wave? */
export const isBossWave = (n) => n % BOSS_EVERY === 0;

/** The name shown on the wave banner and in the HUD ribbon. */
export function waveName(n) {
  return NAMES[(n - 1) % NAMES.length];
}

/**
 * The spawn script for wave `n`: {name, queue}. `at` is seconds into the wave, `lane` a hint the
 * spawner turns into an entry point on the arena edge.
 */
export function planWave(n, rng) {
  const queue = [];
  const push = (kind, at, lane) => queue.push({ kind, at, lane });
  const tier = Math.floor((n - 1) / BOSS_EVERY);
  const drifters = 6 + Math.min(14, n * 2 + tier * 3);
  const shards = n >= 2 ? Math.min(10, 2 + Math.floor(n * 0.9)) : 0;
  const spinners = n >= 3 ? Math.min(6, Math.floor(n / 2) + 1) : 0;
  const bulwarks = n >= 4 ? Math.min(5, 1 + Math.floor((n - 4) / 2)) : 0;

  for (let i = 0; i < drifters; i++) push('drifter', 0.3 + i * (0.42 - Math.min(0.22, n * 0.03)), rng.unit());
  for (let i = 0; i < shards; i++) push('shard', 1.2 + i * 0.85, rng.unit());
  for (let i = 0; i < spinners; i++) push('spinner', 2.1 + i * 1.7, rng.unit());
  for (let i = 0; i < bulwarks; i++) push('bulwark', 2.8 + i * 2.4, rng.unit());
  if (isBossWave(n)) push('coil', 0.8, rng.unit());

  queue.sort((a, b) => a.at - b.at);
  return { name: waveName(n), queue };
}

/**
 * Feeds the queue in: hands back the entries whose time has come and keeps the rest. Returns the
 * spawns for this step.
 */
export function dueSpawns(spawner, dt) {
  spawner.timer += dt;
  const out = [];
  while (spawner.queue.length > 0 && spawner.queue[0].at <= spawner.timer) {
    out.push(spawner.queue.shift());
  }
  spawner.left = spawner.queue.length;
  return out;
}
