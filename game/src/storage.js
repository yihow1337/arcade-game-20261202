// The cabinet's memory: one high score, kept in localStorage when the browser allows it. Every
// call is guarded, because a sandboxed page may refuse storage outright — the game plays the same
// either way, it just forgets.

const KEY = 'voltwhip.hiscore.v1';

/** The best score this browser remembers, or 0. */
export function readHighScore() {
  try {
    const stored = Number.parseInt(localStorage.getItem(KEY) ?? '0', 10);
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  } catch {
    return 0;
  }
}

/** Keeps `score` if it beats what is stored; returns the high score now standing. */
export function writeHighScore(score) {
  const best = Math.max(readHighScore(), Math.floor(score));
  try {
    localStorage.setItem(KEY, String(best));
  } catch {
    // No storage in this context: the run still counts, it just will not outlive the tab.
  }
  return best;
}
