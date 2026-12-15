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
const milestones = Array.isArray(notes.milestones) ? notes.milestones.slice().reverse() : [];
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

const titlePreview = milestones[0]?.id === 'F1';
const gameCards = GAMES.map((game) => {
  const live = built.includes(game);
  const night = game.dir === 'scroller';
  const title = night ? 'The Night Walk' : 'Open World';
  const blurb = live && !titlePreview ? (night ? 'Carry a lantern through five chapters.' : 'Earn a living by the river in Jonakipur.') : game.blurb;
  const icon = night
    ? '<path d="M19 15a10 10 0 0 1-8-11 10 10 0 1 0 11 11z"/><path d="M20 2v6m-3-3h6M7 27h13"/>'
    : '<path d="M15 3v19m-3-15L4 19h8zm6-1 8 12h-8zM2 22h26l-5 5H8z"/>';
  const link = live
    ? `<a class="go" href="../${game.dir}/?v=${short}" aria-label="Open ${title}">Open</a>`
    : '<span class="soon">Not built yet</span>';
  return `<li><svg class="${game.dir}" viewBox="0 0 30 30" aria-hidden="true">${icon}</svg>
    <div><strong>${title}</strong><p>${escapeHtml(blurb)}</p></div>${link}</li>`;
}).join('\n    ');

const reviewBlock = reviewSheets.length
  ? `<h2>Art studies</h2>\n  <ul>\n    ` + reviewSheets.map((file) =>
      `<li><div><strong>${escapeHtml(file.replace(/\.[a-z]+$/i, ''))}</strong></div>` +
      `<a class="plain" href="review/${encodeURIComponent(file)}?v=${short}">View</a></li>`).join('\n    ') + '\n  </ul>\n\n  '
  : '';

const musicRows = (notes.soundtrack ?? []).map(({ title, takes, selected }) => {
  const buttons = takes.map(([id, duration], index) => {
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id) || !/^\d+:\d{2}$/.test(duration))
      fail('Invalid music preview link or duration.');
    const playing = selected === index + 1;
    return `<a ${playing ? 'class="selected" ' : ''}href="https://suno.com/song/${id}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(title)}, take ${index+1}, ${duration}${playing ? ', in game' : ''}">${index+1} <small>${duration}</small></a>`;
  }).join('');
  return `<li><div><strong>${escapeHtml(title)}</strong><div class="takes">${buttons}</div></div></li>`;
}).join('');
const music = musicRows ? `<section id="music"><h2>Music · Lanterns of Bengal</h2>
  <p>Listen on Suno. Gold buttons mark the recordings you can hear in the games.</p>
  <ul>${musicRows}</ul></section>` : '';

function openLink(m) {
  if (!m.open) return '';
  const joiner = m.open.includes('?') ? '&' : '?';
  return `<a class="plain" href="../${m.open}${joiner}v=${short}">Open</a>`;
}
const milestoneRows = milestones.length
  ? milestones.filter(m => titlePreview || m.id !== 'F1').map((m) => `<li><span class="mono">${escapeHtml(m.id ?? '')}</span><div><strong>${escapeHtml(m.title ?? '')}</strong>` +
      `<p>${escapeHtml(m.try ?? '')}</p><p class="meta">${escapeHtml(m.date ?? '')}</p></div>${openLink(m)}</li>`).join('\n    ')
  : '<li><div><p>No milestones recorded yet.</p></div></li>';

// Share the games' local font files, including their Vite content hashes.
const typography = built.length
  ? readdirSync(join(repoRoot, APP_DIR)).find(file => /^typography-[\w-]+\.css$/.test(file))
  : undefined;
if (built.length && !typography) fail('Missing the shared typography stylesheet.');

const previewHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Lanterns of Bengal: preview</title>
${typography ? `<link rel="stylesheet" href="../${APP_DIR}/${typography}">` : ''}
<style>
  :root { color-scheme: dark; --bg: #050815; --text: #ece8e0; --muted: #adaea9; --line: rgba(146,170,167,.22); --accent: #f6c36b; --mono: 'Intel One Mono', Consolas, monospace; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); min-height: 100vh; color: var(--text); font: 16px/1.5 Inter, system-ui, sans-serif; }
  main { width: min(600px, 89vw); margin: 0 auto; padding: clamp(28px, 6vh, 64px) 0; }
  h1 { font: 700 min(7.6vw, 48px)/1.2 Doto, monospace; letter-spacing: .5px; margin: 6px 0 12px; }
  h2, .label { font: 400 12px/1.5 var(--mono); letter-spacing: .16em; text-transform: uppercase; color: var(--accent); margin: 32px 0 8px; }
  .label { margin: 0; }
  .stamp { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 14px; }
  .stamp p:first-child { color: var(--text); font-size: 15px; }
  p { margin: 2px 0 0; color: var(--muted); }
  ul { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
  li { display: flex; gap: 16px; align-items: center; justify-content: space-between; padding: 14px 0; border-bottom: 1px solid var(--line); }
  li > div { min-width: 0; flex: 1; }
  svg { flex: none; width: 30px; height: 30px; color: var(--muted); fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linejoin: round; stroke-linecap: round; }
  .scroller { color: #a6d8ed; }
  .openworld { color: #ffa468; }
  .games p { font-size: 14px; }
  .games a { min-height: 44px; display: grid; place-items: center; }
  .games a:focus-visible, .games a:hover { outline: 2px solid var(--text); outline-offset: 3px; }
  @media (max-width: 360px) { .games li { gap: 10px; } .games svg { width: 22px; } }
  strong { font-family: 'Space Grotesk', sans-serif; font-weight: 700; color: var(--text); }
  .mono, .meta { font-family: var(--mono); font-size: 13px; }
  .mono { color: var(--muted); min-width: 3.5em; align-self: flex-start; padding-top: 2px; }
  .go, .plain { flex: none; color: var(--text); font: 700 16px/1.4 'Space Grotesk', sans-serif; background: rgba(17,25,39,.35); border: 1px solid rgba(246,195,107,.45); text-decoration: none; padding: 8px 18px; }
  .plain { border-color: var(--line); }
  .takes { display: grid; grid-template-columns: repeat(4,1fr); gap: 6px; margin-top: 9px; }
  .takes a { color: var(--accent); border: 1px solid var(--line); display: flex; align-items: center; min-height: 44px; gap: 6px; justify-content: center; font: 16px var(--mono); text-decoration: none; }
  .takes a.selected { color: #161524; background: var(--accent); border-color: var(--accent); }
  .takes a.selected small { color: inherit; }
  .takes small { font-size: 12px; color: var(--muted); }
  .takes a:hover, .takes a:focus-visible { color: var(--accent); border-color: var(--accent); background: #181d2c; }
  #music p { margin-bottom: 14px; }
  .soon { flex: none; color: var(--muted); font-size: 14px; }
  ul.log li { justify-content: flex-start; }
  #stale { display: none; margin: 16px 0 0; padding: 10px 14px; border: 1px solid var(--accent); border-radius: 6px; color: var(--text); }
</style>
</head>
<body>
<main>
  <p class="label">Preview</p>
  <h1>Lanterns of Bengal</h1>
  <div class="stamp">
  <p class="meta">Build ${escapeHtml(short)}</p>
  <p class="meta" id="when" data-built="${escapeHtml(builtAt)}" data-hash="${escapeHtml(sourceHash)}">Built ${escapeHtml(builtAt)}</p>
  </div>
  <p id="stale">A newer build is published. <a href="?v=new" id="reload" style="color: var(--accent)">Reload</a></p>

  <h2>${titlePreview ? 'Title screens' : 'Games'}</h2>
  <ul class="games">
    ${gameCards}
  </ul>

  <h2>Original game</h2>
  <ul class="games">
    <li><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M12 7V5a3 3 0 0 1 6 0v2M9 7h12l3 4H6zm0 5-2 12h16l-2-12M6 27h18M15 15c-1 2-4 5 0 6 4-1 1-4 0-6Z"/></svg>
    <div><strong>Play the prototype</strong><p>Original side-scroller</p></div><a class="plain" href="../" aria-label="Play the prototype">Play</a></li>
  </ul>

  ${music}
  ${reviewBlock}<h2>What to try</h2>
  <p>Development preview in English and বাংলা. The two games have separate saves. The char, market, transit and city visits below leave your saved campaigns untouched.</p>
  <ul class="log">
    ${milestoneRows}
  </ul>
</main>
<script>
  const el = document.getElementById('when');
  const built = new Date(el.dataset.built);
  const minutes = Math.round((Date.now() - built.getTime()) / 60000);
  el.textContent = 'Built ' + (minutes < 1 ? 'just now' : minutes < 120 ? minutes + ' min ago' : built.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }));
  el.title = built.toLocaleString();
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
