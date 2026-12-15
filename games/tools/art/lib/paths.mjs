// Every path the tools read or write, and the guard that keeps writes inside the allowed folders:
// games/art-src/, games/src/<game>/assets/ and games/tmp/. Masters are never overwritten.
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ArtError } from './args.mjs';

export const TOOL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const GAMES_DIR = path.resolve(TOOL_DIR, '..', '..');

// root= lets tests and proofs run the same commands on a scratch copy of the data folders;
// the tools themselves (and node_modules) always come from GAMES_DIR.
export function makePaths(root = GAMES_DIR) {
  const r = path.resolve(root);
  return {
    root: r,
    artSrc: path.join(r, 'art-src'),
    manifest: path.join(r, 'art-src', 'manifest.json'),
    config: path.join(r, 'art-src', 'art.config.json'),
    promptBlocks: path.join(r, 'art-src', 'prompt-blocks.json'),
    masters: path.join(r, 'art-src', 'masters'),
    review: path.join(r, 'art-src', '_review'),
    refs: path.join(r, 'art-src', '_refs'),
    tmp: path.join(r, 'tmp'),
    report: path.join(r, 'tmp', 'art-report.json'),
    prompts: path.join(r, 'tmp', 'art-prompts'),
    assets: (game) => path.join(r, 'src', game, 'assets'),
    nodeModules: path.join(GAMES_DIR, 'node_modules'),
  };
}

function inside(child, parent) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

export function assertWritable(P, file) {
  const abs = path.resolve(file);
  const ok = [P.artSrc, P.tmp, path.join(P.root, 'src')].some((d) => inside(abs, d));
  const assetsOk = !inside(abs, path.join(P.root, 'src')) || /[\\/]src[\\/][a-z]+[\\/]assets[\\/]/.test(abs);
  if (!ok || !assetsOk) {
    throw new ArtError(`Refusing to write ${abs}: the art tools write only under art-src/, src/<game>/assets/ and tmp/.`);
  }
  return abs;
}

export function writeFileSafe(P, file, data) {
  const abs = assertWritable(P, file);
  if (inside(abs, P.masters) && fs.existsSync(abs)) {
    const old = fs.readFileSync(abs);
    if (Buffer.compare(old, Buffer.from(data)) === 0) return abs;
    throw new ArtError(`Refusing to overwrite master ${abs}. A new attempt gets the next version number.`);
  }
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  // Skip identical rewrites so reruns leave file times alone.
  if (fs.existsSync(abs) && Buffer.compare(fs.readFileSync(abs), Buffer.from(data)) === 0) return abs;
  fs.writeFileSync(abs, data);
  return abs;
}

export function removeFileSafe(P, file) {
  const abs = assertWritable(P, file);
  if (inside(abs, P.masters)) throw new ArtError(`Refusing to delete master ${abs}.`);
  if (fs.existsSync(abs)) fs.unlinkSync(abs);
}

// Forward-slash relative path for manifests and reports, the same on Windows and Linux.
export function rel(from, to) {
  return path.relative(from, to).split(path.sep).join('/');
}

export function fromPosix(base, posixRel) {
  if (posixRel.includes('..')) throw new ArtError(`Path ${posixRel} may not contain "..".`);
  return path.join(base, ...posixRel.split('/'));
}
