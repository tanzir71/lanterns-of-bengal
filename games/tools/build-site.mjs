#!/usr/bin/env node
// Build the games and publish them into the repository root.
//
// GitHub Pages serves this repository's root from the main branch, with no
// build step on GitHub. So the built games are committed. This script:
//
//   1. builds the Vite project (when games/vite.config.ts exists) into the
//      git-ignored games/dist/,
//   2. replaces the generated folders at the repository root with that build:
//        /scroller/     the upgraded side-scroller
//        /openworld/    the open-world game
//        /_app/         hashed scripts, styles, fonts and art for both
//   3. writes /preview/ (a phone-friendly page: what is published, what to try,
//      art waiting for approval) and /version.json.
//
// It only ever writes inside those generated paths. The prototype's files
// (index.html, style.css, game.js, assets/ ...) are never touched, and a build
// that would shadow one of them is refused before anything is written.
//
// Run from games/:  npm run build:site
// Then commit the generated paths together with the source that produced them.

import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_DIR, GAMES, GENERATED_DIRS, LEGACY, computeSourceHash, gamesRoot, repoRoot } from './site-lib.mjs';

const distDir = join(gamesRoot, 'dist');
const skipBuild = process.argv.includes('--no-build');

function fail(message) {
  console.error('build:site FAILED\n  ' + message);
  process.exit(1);
}

function git(args, fallback = '') {
  try {
    return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return fallback;
  }
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// 0. Read and check the preview notes first, so a mistake there stops the run
//    before anything is built or replaced.
let notes = { milestones: [] };
const notesFile = join(gamesRoot, 'preview-notes.json');
if (existsSync(notesFile)) {
  try {
    notes = JSON.parse(readFileSync(notesFile, 'utf8'));
  } catch (error) {
    fail(`games/preview-notes.json is not valid JSON: ${error.message}`);
  }
}
const milestones = Array.isArray(notes.milestones) ? notes.milestones.slice(-8).reverse() : [];
// An entry may carry "open": a link into one of the games, for example
// "scroller/?scene=yard". Only links into a published game folder are accepted.
for (const m of milestones) {
  if (m.open === undefined || m.open === '') continue;
  const ok = typeof m.open === 'string' &&
    GAMES.some((g) => m.open === `${g.dir}/` || m.open.startsWith(`${g.dir}/?`)) &&
    !/[\s"'<>\\]|\.\./.test(m.open);
  if (!ok) fail(`games/preview-notes.json: "open" in entry ${m.id ?? '?'} must look like "scroller/?scene=yard" or "openworld/".`);
}

// 1. Build.
const hasProject = existsSync(join(gamesRoot, 'vite.config.ts'));
if (hasProject && !skipBuild) {
  rmSync(distDir, { recursive: true, force: true });
  let vite;
  try {
    vite = await import('vite');
  } catch {
    fail('could not load Vite. Run `npm ci` in games/ first.');
  }
  await vite.build({ root: gamesRoot, logLevel: 'warn' });
}

// 2. Refuse a build that would shadow the prototype or write outside the generated paths.
const allowed = new Set([...GAMES.map((g) => g.dir), APP_DIR]);
const distEntries = existsSync(distDir) ? readdirSync(distDir) : [];
for (const name of distEntries) {
  if (LEGACY.includes(name) || !allowed.has(name)) {
    fail(`the build output contains "${name}". Only ${[...allowed].join(', ')} may be published. ` +
      `Check vite.config.ts: build.assetsDir must be "${APP_DIR}" and each HTML entry must be <game>/index.html.`);
  }
}

// 3. Replace the generated folders at the repository root.
for (const dir of GENERATED_DIRS) rmSync(join(repoRoot, dir), { recursive: true, force: true });
for (const name of distEntries) cpSync(join(distDir, name), join(repoRoot, name), { recursive: true });
const built = GAMES.filter((game) => existsSync(join(repoRoot, game.dir, 'index.html')));

// 4. Preview page, art for approval, version stamp.
const sourceHash = computeSourceHash();
const short = sourceHash.slice(0, 7);
const builtAt = new Date().toISOString();
const parent = git(['rev-parse', 'HEAD'], 'unknown');

const previewDir = join(repoRoot, 'preview');
mkdirSync(previewDir, { recursive: true });

const reviewSrc = join(gamesRoot, 'art-src', '_review');
const reviewSheets = existsSync(reviewSrc)
  ? readdirSync(reviewSrc).filter((f) => /\.(png|webp|jpg)$/i.test(f)).sort().slice(-12).reverse()
  : [];
if (reviewSheets.length) {
  mkdirSync(join(previewDir, 'review'), { recursive: true });
  for (const file of reviewSheets) cpSync(join(reviewSrc, file), join(previewDir, 'review', file));
}

const version = { sourceHash, short, builtAt, builtOnTopOf: parent, games: built.map((g) => g.dir), milestones };
writeFileSync(join(repoRoot, 'version.json'), JSON.stringify(version, null, 2) + '\n');

const gameCards = GAMES.map((game) => {
  const live = built.includes(game);
  const link = live
    ? `<a class="go" href="../${game.dir}/?v=${short}">Open</a>`
    : '<span class="soon">Not built yet</span>';
  return `<li><div><strong>${escapeHtml(game.title)}</strong><p>${escapeHtml(game.blurb)}</p></div>${link}</li>`;
}).join('\n    ');

const reviewBlock = reviewSheets.length
  ? `<h2>Art to approve</h2>\n  <ul>\n    ` + reviewSheets.map((file) =>
      `<li><div><strong>${escapeHtml(file.replace(/\.[a-z]+$/i, ''))}</strong></div>` +
      `<a class="plain" href="review/${encodeURIComponent(file)}?v=${short}">View</a></li>`).join('\n    ') + '\n  </ul>\n\n  '
  : '';

function openLink(m) {
  if (!m.open) return '';
  const joiner = m.open.includes('?') ? '&' : '?';
  return `<a class="plain" href="../${m.open}${joiner}v=${short}">Open</a>`;
}
const milestoneRows = milestones.length
  ? milestones.map((m) => `<li><span class="mono">${escapeHtml(m.id ?? '')}</span><div><strong>${escapeHtml(m.title ?? '')}</strong>` +
      `<p>${escapeHtml(m.try ?? '')}</p><p class="meta">${escapeHtml(m.date ?? '')}</p></div>${openLink(m)}</li>`).join('\n    ')
  : '<li><div><p>No milestones recorded yet.</p></div></li>';

const previewHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Lanterns of Bengal: preview</title>
<style>
  :root { color-scheme: dark; --bg: #050815; --text: rgba(226,220,208,.88); --muted: rgba(226,220,208,.6); --line: rgba(146,170,167,.18); --accent: #f6c36b; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { width: min(680px, 92vw); margin: 0 auto; padding: 40px 0 64px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 4px; }
  h2 { font-size: 13px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); margin: 36px 0 8px; }
  p { margin: 2px 0 0; color: var(--muted); }
  ul { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
  li { display: flex; gap: 16px; align-items: center; justify-content: space-between; padding: 14px 0; border-bottom: 1px solid var(--line); }
  li > div { min-width: 0; }
  strong { font-weight: 600; color: var(--text); }
  .mono, .meta { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; }
  .mono { color: var(--muted); min-width: 3.5em; align-self: flex-start; padding-top: 2px; }
  .go { flex: none; color: var(--bg); background: var(--accent); text-decoration: none; font-weight: 600; padding: 8px 18px; border-radius: 6px; }
  .plain { flex: none; color: var(--text); text-decoration: none; border: 1px solid var(--line); padding: 8px 18px; border-radius: 6px; }
  .soon { flex: none; color: var(--muted); font-size: 14px; }
  ul.log li { justify-content: flex-start; }
  #stale { display: none; margin: 16px 0 0; padding: 10px 14px; border: 1px solid var(--accent); border-radius: 6px; color: var(--text); }
</style>
</head>
<body>
<main>
  <h1>Lanterns of Bengal: preview</h1>
  <p class="meta">Build ${escapeHtml(short)}</p>
  <p class="meta" id="when" data-built="${escapeHtml(builtAt)}" data-hash="${escapeHtml(sourceHash)}">Built ${escapeHtml(builtAt)}</p>
  <p id="stale">A newer build is published. <a href="?v=new" id="reload" style="color: var(--accent)">Reload</a></p>

  <h2>Play</h2>
  <ul>
    ${gameCards}
    <li><div><strong>The original prototype</strong><p>Unchanged, at the site root.</p></div><a class="plain" href="../">Open</a></li>
  </ul>

  ${reviewBlock}<h2>Latest milestones</h2>
  <ul class="log">
    ${milestoneRows}
  </ul>
</main>
<script>
  const el = document.getElementById('when');
  const built = new Date(el.dataset.built);
  const minutes = Math.round((Date.now() - built.getTime()) / 60000);
  el.textContent = 'Built ' + built.toLocaleString() + ' (' + (minutes < 1 ? 'just now' : minutes < 120 ? minutes + ' min ago' : Math.round(minutes / 60) + ' h ago') + ')';
  // This page may be cached for a few minutes; version.json is fetched fresh to say so.
  fetch('../version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json()).then((v) => {
    if (v.sourceHash && v.sourceHash !== el.dataset.hash) {
      document.getElementById('stale').style.display = 'block';
      document.getElementById('reload').href = '?v=' + v.short;
    }
  }).catch(() => {});
</script>
</body>
</html>
`;
writeFileSync(join(previewDir, 'index.html'), previewHtml);

console.log(`build:site OK  published ${built.map((g) => g.dir).join(', ') || 'no games yet (preview page only)'}  (build ${short})`);
console.log('  Generated at the repository root: ' + [...GENERATED_DIRS.filter((d) => existsSync(join(repoRoot, d))), 'version.json'].join(', '));
console.log('  Commit these together with the source, then push.');
