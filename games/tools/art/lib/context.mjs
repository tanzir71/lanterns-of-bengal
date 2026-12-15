// Loads config, manifest and prompt blocks, and answers per-row questions (view, kind, texel
// density, master paths). Also the manifest-level validation rules of docs/ART_BIBLE.md section 4.
import fs from 'node:fs';
import path from 'node:path';
import { makePaths, fromPosix, rel, GAMES_DIR } from './paths.mjs';
import { readConfig, readManifest } from './schema.mjs';
import { ArtError } from './args.mjs';

export function load(named = {}) {
  const P = makePaths(named.root);
  if (!fs.existsSync(P.config)) throw new ArtError(`No art.config.json at ${P.config}.`);
  const cfg = readConfig(P.config);
  const manifest = readManifest(P.manifest);
  const blocks = JSON.parse(fs.readFileSync(P.promptBlocks, 'utf8'));
  return { P, cfg, manifest, blocks };
}

export function rowView(row, cfg) {
  if (row.view) return row.view;
  if (row.kind === 'tile') return 'tile';
  return cfg.games[row.game].view;
}

export function texelsPerMetre(row, cfg) {
  if (row.scale) return row.scale;
  const g = cfg.games[row.game];
  return row.long && g.longTexelsPerMetre ? g.longTexelsPerMetre : g.texelsPerMetre;
}

export function pageGroup(row, cfg) {
  const g = cfg.games[row.game];
  if (g.pageGroup === 'chapter') return `ch${row.chapter || 1}`;
  return 'main';
}

export function masterPath(P, row) {
  return row.file ? fromPosix(P.masters, row.file) : null;
}

// Baked masters are named by view and the module's hash, so a changed module bakes anew and an
// unchanged one is never re-rendered over its old file.
// Test fixtures live with the tools; game modules live under the (possibly overridden) root.
export function modulePath(P, row) {
  return path.join(row.module.startsWith('tools/') ? GAMES_DIR : P.root, ...row.module.split('/'));
}

export function bakedMasterPath(P, row, viewSlug, moduleHash) {
  const v = viewSlug ? `-${viewSlug}` : '';
  return path.join(P.masters, row.game, row.category, `${row.id}${v}-code-${moduleHash.slice(0, 12)}.png`);
}

// "top@90#roll@0.5" -> "top-h90-roll-t0p5": heading h, pose name, pose time t (file and frame ids).
export function viewSlug(view) {
  const m = /^(side|top)(?:@(-?[\d.]+))?(?:#([a-z0-9-]+)(?:@([\d.]+))?)?$/.exec(view);
  if (!m) return view.replace(/[^a-z0-9]+/gi, '-');
  const num = (v) => v.replace('-', 'm').replace(/\./g, 'p');
  return [m[1], m[2] ? `h${num(m[2])}` : '', m[3] || '', m[4] ? `t${num(m[4])}` : ''].filter(Boolean).join('-');
}

const ID = /^([a-z]+)-(sv-)?[a-z0-9]+(-[a-z0-9]+)*$/;

// Manifest rules: naming, prefix agrees with category, side-view ids carry sv, required fields.
export function manifestFailures(manifest, cfg, P) {
  const out = [];
  const seen = new Set();
  const fail = (id, check, value, fix) => out.push({ id, check, value, fix });
  for (const row of manifest.assets) {
    if (seen.has(row.id)) fail(row.id, 'manifest: unique id', 'duplicate', 'Give each asset its own id.');
    seen.add(row.id);
    const m = ID.exec(row.id);
    if (!m) { fail(row.id, 'naming', row.id, 'Ids are <prefix>-<name>, lower case with hyphens.'); continue; }
    const cat = cfg.prefixes[m[1]];
    if (!cat) fail(row.id, 'naming: prefix', m[1], `Use one of: ${Object.keys(cfg.prefixes).join(', ')}.`);
    else if (cat !== row.category) fail(row.id, 'naming: prefix agrees with category', `${m[1]} -> ${cat}, row says ${row.category}`, `Set category to "${cat}" or change the prefix.`);
    const view = rowView(row, cfg);
    if (view === 'side' && !m[2] && row.kind !== 'tile') fail(row.id, 'naming: side-view ids carry sv', row.id, `Rename to ${m[1]}-sv-${row.id.slice(m[1].length + 1)}.`);
    if (view !== 'side' && m[2]) fail(row.id, 'naming: sv only on side-view ids', `${row.id} is ${view}`, 'Remove sv or set the view to side.');
    if (!Object.keys(row.sizeMetres).length) fail(row.id, 'manifest: real size', 'none', 'Give sizeMetres from docs/openworld/WORLD.md or the art file.');
    if (row.status !== 'placeholder' && row.status !== 'rejected') {
      if (row.source === 'image' && (!row.file || !row.sha256 || !row.provenance)) {
        fail(row.id, 'manifest: file and provenance', 'missing', 'Ingest the master: node tools/art/run.mjs ingest id=<id> from=<file>.');
      }
      if (row.file && (!row.sha256 || !row.provenance)) fail(row.id, 'manifest: file and provenance', 'image candidate without hash or provenance', 'Ingest the image: node tools/art/run.mjs ingest id=<id> from=<file>.');
      if (row.source === 'code' && (!row.module || !row.views || !row.triangleBudget || !row.codeProvenance)) {
        fail(row.id, 'manifest: code row fields', 'missing module, views, triangleBudget or codeProvenance', 'Code rows need module, views, triangleBudget and codeProvenance (moduleSha256, model named by the agent).');
      }
    }
    if (row.file && !row.file.startsWith(`${row.game}/${row.category}/${row.id}-v`)) {
      fail(row.id, 'manifest: file path', row.file, `Masters live at ${row.game}/${row.category}/${row.id}-v<n>.png.`);
    }
    if (row.module && !/^(src\/(scroller|openworld)\/models\/|tools\/art\/test\/fixtures\/)[a-z0-9/_-]+\.(m?js)$/.test(row.module)) {
      fail(row.id, 'manifest: module path', row.module, 'Code modules live under src/<game>/models/ (test fixtures under tools/art/test/fixtures/).');
    }
    if (row.game === 'scroller' && row.kind !== 'tile' && !row.chapter && row.status !== 'placeholder') {
      fail(row.id, 'manifest: chapter', 'none', 'Night-walk rows carry a chapter so pages load per chapter.');
    }
  }
  // Every master on disk belongs to a row (old versions of a row's id count as its history).
  if (fs.existsSync(P.masters)) {
    const ids = new Set(manifest.assets.map((r) => r.id));
    for (const f of walk(P.masters)) {
      const base = path.basename(f);
      if (!base.endsWith('.png')) continue;
      if (/^_(smoke|refs)\//.test(rel(P.masters, f))) continue; // smoke-test images and legacy reference crops have no rows
      const owned = [...ids].some((id) => /^-(v\d+\.png$|code-|side|top)/.test(base.slice(id.length)) && base.startsWith(id));
      if (!owned) fail(base, 'manifest: every file has a row', rel(P.masters, f), 'Add a manifest row for it or move it out of art-src/masters/.');
    }
  }
  return out;
}

export function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p)); else out.push(p);
  }
  return out;
}
