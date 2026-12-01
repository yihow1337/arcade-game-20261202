// VOLTWHIP — make.fun hand-in program (Node 22, standard library only).
//
// The entry itself is the static tree in game/: game/index.html plus the ES modules under
// game/src/, no build step, no library, no network request. This program only hands it in. It
// copies game/ and screenshots/ next to this file into /output and writes /output/dossier.json
// with buildDossier from vendor/makefun-game.ts, the summary the judge reads.
//
// Locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it with `node serve.ts`, then open http://localhost:8080.

import { cpSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/** The scorer's own ceilings: the dossier text cap plus the caps that refuse what the gate would refuse. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Every plain file under `dir`, each with its path relative to `dir` and its bytes, in walk order. */
function filesUnder(dir: string): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  const walk = (at: string): void => {
    for (const entry of readdirSync(at, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const full = join(at, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) found.push({ path: relative(dir, full).split('\\').join('/'), bytes: lstatSync(full).size });
    }
  };
  walk(dir);
  return found;
}

/** What the hand-in holds, for the log line and for the report a refusal prints. */
function inventory(): string[] {
  const game = filesUnder(join(output, 'game'));
  const shots = filesUnder(join(output, 'screenshots'));
  const total = game.reduce((sum, f) => sum + f.bytes, 0);
  return [
    `game/: ${game.length} files, ${total} bytes`,
    `screenshots/: ${shots.map((f) => `${f.path} (${f.bytes} bytes)`).join(', ') || 'none'}`,
  ];
}

mkdirSync(output, { recursive: true });
cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(output, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(output, CAPS);
  writeFileSync(join(output, 'dossier.json'), dossier);
  console.log(`voltwhip: handed in to ${output}`);
  for (const line of inventory()) console.log(`  ${line}`);
  console.log(`  dossier.json: ${dossier.length} bytes`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal and the grader keeps its output from us, so print the
  // refusal beside what the hand-in actually holds and fail the run.
  console.error(`voltwhip: no dossier.json written — ${err.message}`);
  for (const line of inventory()) console.error(`  ${line}`);
  process.exitCode = 1;
}
