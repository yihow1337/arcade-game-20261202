// The one source of chance in the game. Every spawn, spark and wobble draws from a seeded stream,
// so `?shot=cover&seed=7` renders the same frame on every machine and in every browser.

/** A seeded pseudo-random stream (mulberry32), with the shapes the game actually asks for. */
export function createRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    unit: next,
    /** A float in [lo, hi). */
    range: (lo, hi) => lo + next() * (hi - lo),
    /** An integer in [lo, hi]. */
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    /** A float in [-span, span). */
    spread: (span) => (next() * 2 - 1) * span,
    angle: () => next() * Math.PI * 2,
    pick: (items) => items[Math.floor(next() * items.length)],
    chance: (p) => next() < p,
  };
}

/** The seed a query string asks for, else the fallback. */
export function seedFromQuery(search, fallback = 7) {
  const asked = new URLSearchParams(search).get('seed');
  const value = Number.parseInt(asked ?? '', 10);
  return Number.isFinite(value) ? value : fallback;
}
