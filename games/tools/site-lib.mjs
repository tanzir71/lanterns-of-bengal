// Shared by build-site.mjs, check-site.mjs and wait-for-deploy.mjs.
//
// The published site is the repository root itself (GitHub Pages, "Deploy from
// a branch", main, root). Next to the frozen prototype, the build owns exactly
// these generated paths, and nothing else at the root is ever written by tools:

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const gamesRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const repoRoot = resolve(gamesRoot, '..');

/** New games. `dir` is both the Vite entry folder under games/ and the published folder at the root. */
export const GAMES = [
  { dir: 'scroller', title: 'Lanterns of Bengal: the night walk', blurb: 'The upgraded 2D side-scroller.' },
  { dir: 'openworld', title: 'Lanterns of Bengal: open world', blurb: 'The top-down open-world game.' },
];

/** Folder for hashed scripts, styles, fonts and art. Must match build.assetsDir in vite.config.ts. */
export const APP_DIR = '_app';

/** Generated paths at the repository root. Committed, never edited by hand. */
export const GENERATED_DIRS = [...GAMES.map((g) => g.dir), APP_DIR, 'preview'];
export const GENERATED_FILES = ['version.json'];

/** The prototype's published files. Tools never write these names. */
export const LEGACY = ['index.html', 'style.css', 'game.js', 'assets', '.htaccess', '.nojekyll', '.gitattributes'];

/** Commit that holds the prototype as it must stay. The same value is in check-legacy.mjs and the pre-push hook. */
export const LEGACY_BASELINE = '15d13fcf88537b19602f14fdaf0f0ba857135ec6';

const TEXT = /\.(ts|mts|js|mjs|json|html|css|md|svg|txt|ink|glsl|vert|frag|yml|yaml)$/i;
// masters/ holds git-ignored source files (art and audio as downloaded); they never feed the build directly.
const SKIP_DIRS = new Set(['node_modules', 'dist', '.verify', 'test-results', 'playwright-report', 'tmp', 'masters']);

export function listFiles(dir, base = dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listFiles(full, base));
    else out.push(relative(base, full).split(sep).join('/'));
  }
  return out.sort();
}

/**
 * One hash over everything the published build depends on. Text files are
 * hashed with LF line endings so Windows and Linux checkouts agree.
 */
export function computeSourceHash() {
  const hash = createHash('sha256');
  const inputs = [];
  for (const dir of ['src', ...GAMES.map((g) => g.dir), 'public', 'audio-src', 'art-src/_review']) {
    for (const file of listFiles(join(gamesRoot, dir))) inputs.push(`${dir}/${file}`);
  }
  for (const file of ['vite.config.ts', 'tsconfig.json', 'package.json', 'package-lock.json', 'preview-notes.json', 'site.config.json']) {
    if (existsSync(join(gamesRoot, file))) inputs.push(file);
  }
  for (const file of inputs.sort()) {
    let bytes = readFileSync(join(gamesRoot, file));
    if (TEXT.test(file)) bytes = Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
    hash.update(file + '\0');
    hash.update(bytes);
    hash.update('\0');
  }
  return hash.digest('hex');
}

export function readVersion(root = repoRoot) {
  const file = join(root, 'version.json');
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}
