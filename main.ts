// Ember Kitchen — hand-in program for best-roguelike-deckbuilder-game-20261212-1600.
// Node 22+, standard library only. Copies game/ and screenshots/ from beside
// this file into the output directory and writes dossier.json with the kit's
// vendored buildDossier. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The cook climbs fifteen rooms to cater the crater feast; this file just
// carries the wok, the deck, and the screenshots up the mountain intact.
// Checked locally 12 Dec: dossier.json writes clean at ~0.88 MB, under cap.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

function pickOutputDir(): string {
  const wanted = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  for (const candidate of [wanted, join(here, 'output')]) {
    try {
      mkdirSync(candidate, { recursive: true });
      return candidate;
    } catch {
      // try the next candidate
    }
  }
  throw new Error('main.ts: cannot create any output directory (tried ' + wanted + ' and ./output)');
}

const out = pickOutputDir();

cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('main.ts: wrote ' + join(out, 'dossier.json') + ' (' + dossier.length + ' bytes)');
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
