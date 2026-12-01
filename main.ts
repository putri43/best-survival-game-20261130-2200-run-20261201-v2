// Emberfall Isle v2 — the entrypoint (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into the output
// directory and writes dossier.json there with the vendored make.fun
// library, exactly as the gate rebuilds it.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output; inside
// it the program writes to /output. Nothing is read over the network
// and the run is deterministic: two runs write the same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });

function copyInto(name: string, required: boolean): void {
  const src = join(rootDir, name);
  if (!required && !existsSync(src)) return;
  cpSync(src, join(outDir, name), { recursive: true });
}

copyInto('game', true);
copyInto('screenshots', false);

// The scorer's own caps: only text_max_bytes shapes the bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, or a path over 1000 bytes).
const limits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossierPath = join(outDir, 'dossier.json');
try {
  const dossier = buildDossier(outDir, limits);
  writeFileSync(dossierPath, dossier);
  console.log(`dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  console.error(`main.ts: no dossier.json written: ${(err as Error).message}`);
  process.exitCode = 1;
}
