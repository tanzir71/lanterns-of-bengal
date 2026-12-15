// bake: render code-made three.js modules into masters. A tiny static server and headless
// Chromium (Playwright) start and stop inside the one command; no detached processes.
// Checks: forbidden-API scan, materials and lights at runtime, triangle budget, NaN and zero-area
// triangles, floating parts and required named parts, bounding box in metres against the
// manifest, premultiplied read-back, determinism (two fresh page loads, identical bytes), nothing
// clipped by the frame. Then the ordinary image checks run in the pipeline.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { BAKE_HTML } from './bakepage.mjs';
import { scanModule } from './modscan.mjs';
import { boxDownscale, flipY, encodePng, sha256 } from './raster.mjs';
import { GAMES_DIR, writeFileSafe } from './paths.mjs';
import { bakedMasterPath, viewSlug, texelsPerMetre, modulePath } from './context.mjs';
import { ArtError } from './args.mjs';

function parseView(v) {
  const m = /^(side|top)(?:@(-?[\d.]+))?(?:#([a-z0-9-]+)(?:@([\d.]+))?)?$/.exec(v);
  return { spec: v, camera: m[1], heading: m[2] ? +m[2] : 0, pose: m[3] || null, t: m[4] ? +m[4] : 0 };
}

const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html' };

function startServer(roots) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    let file = null;
    if (url === '/bake.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(BAKE_HTML); return; }
    for (const [prefix, dir] of roots) {
      if (!url.startsWith(prefix)) continue;
      const f = path.resolve(dir, '.' + url.slice(prefix.length - 1));
      if (f.startsWith(path.resolve(dir) + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) file = f;
    }
    if (!file) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function launch(named) {
  const { chromium } = await import('@playwright/test'); // the declared dependency re-exports it
  const args = ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const tries = [];
  if (named.browser) tries.push({ executablePath: named.browser });
  tries.push({}, { channel: 'chrome' });
  const errors = [];
  for (const t of tries) {
    try { const b = await chromium.launch({ headless: true, args, ...t }); return { browser: b, how: t.executablePath || t.channel || 'playwright chromium' }; } catch (e) { errors.push(`${t.executablePath || t.channel || 'playwright chromium'}: ${e.message.split('\n')[0]}`); }
  }
  throw new ArtError(`No headless browser for baking.\n    ${errors.join('\n    ')}`, { fix: 'Run "npx playwright install chromium" in games/, or pass browser=<path to chrome>.' });
}

async function renderOnce(page, base, spec) {
  await page.goto(`${base}/bake.html`);
  await page.waitForFunction(() => window.__ready === true);
  return page.evaluate((s) => window.__bake(s), spec);
}

export async function bakeRows(ctx, rows, named = {}) {
  const { P, cfg } = ctx;
  const failures = [], report = [], baked = [];
  if (!rows.length) return { failures, report, baked };
  const fail = (id, check, value, limit, fix) => failures.push({ id, check, value, limit, fix });
  const todo = [];
  for (const row of rows) {
    const file = modulePath(P, row);
    if (!fs.existsSync(file)) { fail(row.id, 'bake: module present', row.module, 'a file', 'Write the module (node tools/art/run.mjs prompt id=<id> prints the brief).'); continue; }
    const src = fs.readFileSync(file, 'utf8');
    const hash = sha256(Buffer.from(src));
    const scan = scanModule(src, cfg);
    if (scan.problems.length) { for (const p of scan.problems) fail(row.id, 'bake: forbidden API', `line ${p.line}: ${p.why}${p.text ? ` (${p.text})` : ''}`, 'none', 'Remove it; see the module brief.'); continue; }
    if (row.codeProvenance && row.codeProvenance.moduleSha256 && row.codeProvenance.moduleSha256 !== hash) fail(row.id, 'bake: module matches its provenance', hash.slice(0, 12), row.codeProvenance.moduleSha256.slice(0, 12), 'The module changed since its provenance was recorded: update codeProvenance (moduleSha256, model named by the agent).');
    const views = (row.views || ['side']).map(parseView);
    const tpm = texelsPerMetre(row, cfg);
    const outs = views.map((v) => ({ v, file: bakedMasterPath(P, row, views.length > 1 ? viewSlug(v.spec) : '', hash) }));
    const fresh = outs.every((o) => fs.existsSync(o.file) && fs.existsSync(o.file.replace(/\.png$/, '.json')));
    if (fresh && named.force !== '1') { for (const o of outs) baked.push({ rowId: row.id, ...JSON.parse(fs.readFileSync(o.file.replace(/\.png$/, '.json'), 'utf8')), file: o.file }); report.push({ id: row.id, reused: true }); continue; }
    todo.push({ row, file, hash, views, tpm, outs });
  }
  if (!todo.length) return { failures, report, baked };
  const roots = [['/three/', path.join(GAMES_DIR, 'node_modules', 'three', 'build')], ['/three-addons/', path.join(GAMES_DIR, 'node_modules', 'three', 'examples', 'jsm')], ['/games/', GAMES_DIR], ['/root/', P.root]];
  const server = await startServer(roots);
  let browser = null;
  try {
    const l = await launch(named);
    browser = l.browser;
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const t of todo) await bakeOne(ctx, t, browser, base, l.how, fail, report, baked);
  } finally {
    if (browser) await browser.close();
    await new Promise((r) => server.close(r));
  }
  return { failures, report, baked };
}

async function bakeOne(ctx, t, browser, base, how, fail, report, baked) {
  const { P, cfg } = ctx;
  const { row } = t;
  const rel = t.file.startsWith(P.root + path.sep) && !row.module.startsWith('tools/') ? `/root/${row.module}` : `/games/${row.module}`;
  const spec = {
    moduleUrl: rel, seed: 1, texelsPerMetre: t.tpm, supersample: cfg.bake.supersample, marginTexels: cfg.bake.marginTexels, parts: row.parts || [],
    views: t.views.map((v) => ({ slug: v.spec, camera: v.camera, heading: v.heading, pose: v.pose, t: v.t })),
  };
  const runs = [];
  for (let k = 0; k < 2; k++) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    try { runs.push(await renderOnce(page, base, spec)); } catch (e) { fail(row.id, 'bake: module runs', (errors[0] || e.message).split('\n')[0], 'no error', 'Fix the module so build(THREE, opts) returns an Object3D without throwing.'); await page.close(); return; }
    await page.close();
  }
  const rep = { id: row.id, browser: how, gl: runs[0][0]?.gl, views: [] };
  for (let i = 0; i < t.views.length; i++) {
    const a = runs[0][i], b = runs[1][i], o = t.outs[i];
    const raw = Buffer.from(a.pixels, 'base64');
    const det = sha256(raw) === sha256(Buffer.from(b.pixels, 'base64'));
    if (!det) fail(row.id, 'bake: deterministic', `${t.views[i].spec}: two renders differ`, 'identical bytes', 'The module uses an unseeded source of variation (Math.random, time, iteration order of an object). Seed everything from opts.seed.');
    let premul = 0;
    for (let p = 0; p < raw.length; p += 4) if (raw[p] > raw[p + 3] || raw[p + 1] > raw[p + 3] || raw[p + 2] > raw[p + 3]) premul++;
    if (premul) fail(row.id, 'bake: premultiplied read-back', `${premul} px with colour above alpha`, 0, 'A material writes colour without matching alpha; use opaque MeshBasicMaterial or standard blending.');
    const full = flipY({ w: a.width, h: a.height, data: new Uint8Array(raw) });
    const img = boxDownscale(full, cfg.bake.supersample, true);
    let border = 0;
    for (let x = 0; x < img.w; x++) { if (img.data[x * 4 + 3]) border++; if (img.data[((img.h - 1) * img.w + x) * 4 + 3]) border++; }
    for (let y = 0; y < img.h; y++) { if (img.data[y * img.w * 4 + 3]) border++; if (img.data[(y * img.w + img.w - 1) * 4 + 3]) border++; }
    if (border) fail(row.id, 'bake: nothing clipped by the frame', `${border} px on the border`, 0, 'Geometry outside its own bounding box (a shader offset?); report it.');
    const inf = a.info;
    if (inf.lights.length) fail(row.id, 'bake: no lights', inf.lights.join(','), 'none', 'Remove lights: the art is unlit.');
    if (inf.disallowedMaterials.length) fail(row.id, 'bake: unlit materials only', inf.disallowedMaterials.join(','), 'MeshBasicMaterial, LineBasicMaterial', 'Use MeshBasicMaterial (flat or vertex colours).');
    if (inf.badTextures.length) fail(row.id, 'bake: textures drawn in code', inf.badTextures.join(','), 'CanvasTexture or DataTexture', 'Draw textures with CanvasTexture.');
    if (inf.nanPositions) fail(row.id, 'bake: finite geometry', `${inf.nanPositions} NaN or infinite coordinates`, 0, 'Fix the geometry maths.');
    if (inf.degenerate) fail(row.id, 'bake: no zero-area triangles', inf.degenerate, 0, 'Remove collapsed triangles (they flicker and waste the budget).');
    if (inf.floating.length) fail(row.id, 'bake: no floating parts', inf.floating.slice(0, 6).join(', '), 'every part reaches the ground through touching parts', 'Attach or remove the floating parts.');
    if (i === 0 && inf.missingParts.length) fail(row.id, 'bake: required parts present', inf.missingParts.join(', '), (row.parts || []).join(', '), 'Name the meshes or groups after the parts listed in the row.');
    if (row.triangleBudget && inf.triangles > row.triangleBudget) fail(row.id, 'bake: triangle budget', inf.triangles, row.triangleBudget, 'Simplify the model or merge by colour.');
    if (i === 0) checkBox(row, a.bbox, cfg, fail);
    const png = await encodePng(img);
    try { writeFileSafe(P, o.file, png); } catch (e) { fail(row.id, 'bake: same bytes as the earlier bake', o.file, 'identical', 'A master for this module hash exists with different pixels: the renderer differs from the machine that baked it. Delete that baked master if you mean to rebake here.'); continue; }
    const meta = { frameId: t.views.length > 1 ? `${row.id}.${viewSlug(t.views[i].spec)}` : row.id, view: t.views[i].spec, pivot: { x: a.pivot.x, y: a.pivot.y }, texelsPerMetre: t.tpm, moduleSha256: t.hash, bboxMetres: a.bbox, triangles: inf.triangles, size: { w: img.w, h: img.h } };
    writeFileSafe(P, o.file.replace(/\.png$/, '.json'), JSON.stringify(meta, null, 2) + '\n');
    baked.push({ rowId: row.id, ...meta, file: o.file });
    rep.views.push({ view: t.views[i].spec, size: meta.size, pivot: meta.pivot, triangles: inf.triangles, meshes: inf.meshes, materials: inf.materials, deterministic: det });
  }
  report.push(rep);
}

function checkBox(row, bbox, cfg, fail) {
  const size = [0, 1, 2].map((k) => bbox.max[k] - bbox.min[k]);
  const dims = { length: size[0], height: size[1], width: size[2] };
  for (const [k, want] of Object.entries(row.sizeMetres)) {
    const err = dims[k] / want - 1;
    if (Math.abs(err) > cfg.limits.bakeBboxTolerance) fail(row.id, `bake: ${k} matches the manifest`, `${dims[k].toFixed(3)} m (${(err * 100).toFixed(1)}%)`, `${want} m within ${cfg.limits.bakeBboxTolerance * 100}%`, 'Fix the model to the dimension table (x = length, y = height, z = width).');
  }
  if (Math.abs(bbox.min[1]) > 0.01) fail(row.id, 'bake: standing on the ground', `lowest point at y = ${bbox.min[1].toFixed(3)} m`, '0 within 0.01 m', 'Put the origin on the ground: the lowest point must be at y = 0.');
}

export function bakedFor(bake) {
  const m = new Map();
  for (const b of bake.baked) { if (!m.has(b.rowId)) m.set(b.rowId, []); m.get(b.rowId).push(b); }
  return m;
}
