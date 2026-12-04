// Vespera Drift — entrypoint (Node 22, standard library only).
// Hands the game in: copies this repository's game/ and screenshots/ to
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// The program runs twice and both runs must write the same bytes, so there
// is no clock, no randomness and no environment read here beyond the output
// directory override the kit documents.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of listRefusals(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

// A second opinion on the same caps buildDossier enforces, so a local run
// names every problem at once instead of stopping at the first refusal.
function listRefusals(dir) {
  const found = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path, rel) => {
    for (const e of readdirSync(path, { withFileTypes: true })) {
      const child = join(path, e.name);
      const relChild = rel ? `${rel}/${e.name}` : e.name;
      entries += 1;
      if (Buffer.byteLength(relChild) > 1000) found.push(`dossier cap: game/${relChild} path over 1000 bytes`);
      const st = lstatSync(child);
      if (st.isDirectory()) walk(child, relChild);
      else if (st.isFile()) bytes += st.size;
      else found.push(`dossier: game/${relChild} is not a plain file`);
    }
  };
  try {
    walk(gameDir, '');
  } catch {
    found.push('dossier: game/ is missing or unreadable');
  }
  if (entries > 993) found.push(`dossier cap: game/ has ${entries} entries (max 993)`);
  if (bytes > 50331648) found.push(`dossier cap: game/ is ${bytes} bytes (max 50331648)`);
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) found.push('dossier: game/index.html is missing');
  else if (lstatSync(index).size > 1048576) found.push('dossier cap: game/index.html over 1 MiB');

  const shotsDir = join(dir, 'screenshots');
  let shots = [];
  try {
    shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    found.push('dossier: screenshots/ is missing or unreadable');
  }
  if (shots.length < 3) found.push(`dossier: screenshots/ holds ${shots.length} images (need 3 or 4)`);
  if (shots.length > 4) found.push(`dossier cap: screenshots/ holds ${shots.length} images (max 4)`);
  for (const name of shots) {
    const p = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name} has an invalid name`);
    if (lstatSync(p).size > 262144) found.push(`dossier cap: screenshots/${name} over 256 KiB`);
    const head = readFileSync(p).subarray(0, 8);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return found;
}
