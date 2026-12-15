#!/usr/bin/env node
// Published-site check.
//
// The built games are committed at the repository root (see build-site.mjs).
// This script fails (exit code 1) when what is about to be pushed is not the
// build of the current source, or is broken:
//
//   - version.json is missing, or its sourceHash differs from the hash of the
//     current build inputs (someone changed source and did not rebuild);
//   - a published game's index.html points at a file that is not in /_app/;
//   - a generated path is missing for a game that version.json lists;
//   - the generated paths have grown past the size budget (GitHub Pages allows
//     a 1 GB site; built files also stay in git history for good).
//
// It needs only Node. It runs in `npm run verify` and in the git pre-push hook.
//
// Run from games/:  npm run check:site

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { APP_DIR, GAMES, GENERATED_DIRS, computeSourceHash, listFiles, readVersion, repoRoot } from './site-lib.mjs';

/** Budget for everything the build publishes, in megabytes. Raising it is the owner's decision. */
const SITE_BUDGET_MB = 150;

const problems = [];
const version = readVersion();

if (!version) {
  problems.push('version.json is missing or unreadable at the repository root.');
} else {
  const now = computeSourceHash();
  if (version.sourceHash !== now) {
    problems.push(`the published build (${String(version.sourceHash).slice(0, 7)}) is not built from the current source (${now.slice(0, 7)}).`);
  }
  for (const dir of version.games ?? []) {
    const html = join(repoRoot, dir, 'index.html');
    if (!GAMES.some((g) => g.dir === dir)) {
      problems.push(`version.json lists an unknown game: ${dir}`);
    } else if (!existsSync(html)) {
      problems.push(`${dir}/index.html is missing.`);
    } else {
      const text = readFileSync(html, 'utf8');
      const refs = [...text.matchAll(/(?:src|href)="\.\.\/(_app\/[^"?#]+)/g)].map((m) => m[1]);
      if (!refs.length) problems.push(`${dir}/index.html references nothing in /${APP_DIR}/.`);
      for (const ref of refs) {
        if (!existsSync(join(repoRoot, ref))) problems.push(`${dir}/index.html points at a missing file: ${ref}`);
      }
    }
  }
  if (!existsSync(join(repoRoot, 'preview', 'index.html'))) problems.push('preview/index.html is missing.');
}

let bytes = 0;
for (const dir of GENERATED_DIRS) {
  for (const file of listFiles(join(repoRoot, dir))) bytes += statSync(join(repoRoot, dir, file)).size;
}
const megabytes = bytes / (1024 * 1024);
if (megabytes > SITE_BUDGET_MB) {
  problems.push(`the generated paths hold ${megabytes.toFixed(1)} MB, over the ${SITE_BUDGET_MB} MB budget. Ask the owner before raising it.`);
}

if (problems.length) {
  console.error('check:site FAILED');
  for (const p of problems) console.error('  ' + p);
  console.error('');
  console.error('Run `npm run build:site` in games/, commit the generated paths, then push.');
  process.exit(1);
}

console.log(`check:site OK  build ${version.short} matches the current source; games: ${(version.games ?? []).join(', ') || 'none yet'}; ${megabytes.toFixed(1)} MB published`);
