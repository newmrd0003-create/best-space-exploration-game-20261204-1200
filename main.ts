// Kestrel Expedition — entry program (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library, no
// network request). This program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Count plain files under a directory, recursively.
function countFiles(dir: string): number {
  let n = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    n += e.isDirectory() ? countFiles(join(dir, e.name)) : 1;
  }
  return n;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  // A short build summary on stdout: the dossier's bytes, the game's file
  // count, and the screenshots handed in — the local run's proof it worked.
  const dossierBytes = statSync(join(out, 'dossier.json')).size;
  const gameFiles = countFiles(join(out, 'game'));
  const shotNames = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  console.log(`main.ts: dossier.json ${dossierBytes.toLocaleString('en-US')} bytes, game/ ${gameFiles} files, screenshots: ${shotNames.join(', ')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(dossierRefusals(out).map((line) => `  ${line}`).join('\n'));
  process.exitCode = 1;
}

// ---- what buildDossier would refuse, in plain lines (for the local run) ----

function dossierRefusals(dir: string): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  try {
    let entries = 0;
    let bytes = 0;
    const walk = (d: string): void => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        entries++;
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.isFile()) bytes += statSync(p).size;
        else found.push(`dossier: game/${p.slice(gameDir.length + 1)} is not a plain file`);
      }
    };
    walk(gameDir);
    if (entries > 993) found.push(`dossier cap: game/ has ${n(entries)} files and directories (max 993)`);
    if (bytes > 50331648) found.push(`dossier cap: game/ is ${n(bytes)} bytes (max 48 MiB)`);
    if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  } catch {
    found.push('dossier: game/ cannot be read');
  }
  try {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max 4)`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name} has a bad name`);
      const size = statSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${n(size)} bytes (max 256 KiB)`);
    }
  } catch {
    found.push('dossier: screenshots/ cannot be read');
  }
  return found;
}
