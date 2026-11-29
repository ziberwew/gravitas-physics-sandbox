// GRAVITAS — Physics Sandbox Studio: the hand-in program (Node 22, stdlib only).
//
// The game is the static site in game/ — open game/index.html in a desktop
// browser and it plays, with no build step and no network. This program is
// what the grader runs to take the game in: it copies game/ and
// screenshots/ into the output directory and writes dossier.json, the
// summary the judge reads, with the kit's vendored buildDossier so the
// dossier is exactly the one the library builds from these files.
//
// Run it locally before submitting:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a package the scorer would refuse is
// refused here first with a readable reason: the dossier text is capped at
// 160 KiB, screenshots at 4 files of 256 KiB, game/ at 993 entries, 48 MiB
// in all, and no path under game/ longer than 1000 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// A short pre-flight over the screenshots, the failure a maker is most
// likely to meet: too many shots, or one over the size cap. buildDossier
// remains the authority on everything else.
function checkScreenshots(dir: string): string[] {
  const problems: string[] = [];
  if (!existsSync(dir)) return ['screenshots/ is missing: the game needs 3 or 4 screenshots, the first by name is the cover'];
  const names = readdirSync(dir).filter((name) => !name.startsWith('.')).sort();
  if (names.length < 3 || names.length > caps.screenshots.max) {
    problems.push(`screenshots/ holds ${names.length} files; the gate takes 3 or 4`);
  }
  for (const name of names) {
    const bytes = lstatSync(join(dir, name)).size;
    if (bytes > caps.screenshots.max_bytes) {
      problems.push(`screenshots/${name} is ${bytes} bytes, over the ${caps.screenshots.max_bytes}-byte cap`);
    }
  }
  return problems;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const problems = checkScreenshots(join(out, 'screenshots'));
if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  process.exit(1);
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`GRAVITAS handed in: game/ and screenshots/ copied to ${out}, dossier.json written.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
