// `all`: bake code rows, then every row with a master through the pipeline, duplicates and
// category outliers, atlases per game, contact sheets, and the run report. Without masters it
// validates the manifest and the committed atlases only and rebuilds nothing.
import fs from 'node:fs';
import path from 'node:path';
import { load, rowView, texelsPerMetre, pageGroup, masterPath, manifestFailures } from './context.mjs';
import { readImage, sha256 } from './raster.mjs';
import { processMaster } from './process.mjs';
import { dhashTrimmed, hamming, styleFeatures, outliers } from './quality.mjs';
import { buildAtlases, validateAtlases } from './atlas.mjs';
import { contactSheet, edgeSheet } from './contact.mjs';
import { toPng } from './draw.mjs';
import { writeFileSafe } from './paths.mjs';
import { today, checkDate } from './args.mjs';
import { printFailures, writeRunReport } from './report.mjs';
import { bakeRows, bakedFor } from './bake.mjs';

export function specOf(row, cfg) {
  const kind = row.kind === 'parts' ? 'sprite' : row.kind;
  return {
    id: row.id, game: row.game, view: rowView(row, cfg), kind, category: row.category, sizeMetres: row.sizeMetres, fit: row.fit,
    alphaRoute: row.alphaRoute, merge: row.merge, harmonise: row.harmonise, source: row.source, symmetric: row.symmetric,
    innerPad: cfg.pack.innerPad[row.category] || 0,
  };
}

// A baked master carries its own density and pivot; its view comes from the bake.
export function masterSpec(spec, m) {
  // Nose-up and mirror checks hold for the unrotated top view only, not for heading frames.
  const h = m.view && /^top@(-?[\d.]+)/.exec(m.view), turned = h && Number(h[1]) % 360 !== 0;
  return { ...spec, symmetric: spec.symmetric && !turned, source: m.source, masterTexelsPerMetre: m.masterTpm, pivotOverride: m.pivot, frameId: m.frameId, view: m.view ? (m.view.startsWith('top') ? 'top' : 'side') : spec.view };
}

export function setsOf(row, cfg) {
  const tpm = texelsPerMetre(row, cfg);
  return cfg.games[row.game].sets.map((s) => ({ name: s.name, texelsPerMetre: Math.round(tpm * s.factor) }));
}

// The masters of one row: the image master (file) and/or baked code masters, one per view.
export async function mastersOf(ctx, row, bakes) {
  const out = [];
  if (row.file) {
    const f = masterPath(ctx.P, row);
    if (fs.existsSync(f)) out.push({ source: 'image', version: +/-v(\d+)\.png$/.exec(row.file)[1], file: f, frameId: row.id });
  }
  for (const b of bakes.get(row.id) || []) out.push({ source: 'code', file: b.file, frameId: b.frameId, view: b.view, pivot: b.pivot, masterTpm: b.texelsPerMetre });
  return out;
}

export async function runAll(named) {
  const ctx = load(named);
  const { P, cfg, manifest } = ctx;
  const date = checkDate(named.date || today());
  const release = named.build === 'release';
  const failures = manifestFailures(manifest, cfg, P), warnings = [];
  const rows = manifest.assets.filter((r) => r.status !== 'placeholder' && r.status !== 'rejected');
  const missing = rows.filter((r) => r.file && !fs.existsSync(masterPath(P, r))).map((r) => `${r.id}: art-src/masters/${r.file}`);
  if (missing.length) {
    console.log(`Masters missing (${missing.length}); validating the manifest and the committed atlases only. Rebuilt nothing.`);
    for (const m of missing) console.log(`  missing ${m}`);
    failures.push(...(await validateAtlases(P, manifest, cfg)));
    printFailures(failures);
    writeRunReport(P, { date, mode: 'validate-only', missing, failures, warnings });
    return failures.length ? 1 : 0;
  }
  // 1. Bake code modules first (a row may carry an image master and a module for comparison).
  const bake = await bakeRows(ctx, rows.filter((r) => r.module), named);
  failures.push(...bake.failures);
  const bakes = bakedFor(bake);
  // 2. Every master through the pipeline.
  const results = [];
  for (const row of rows) {
    const spec = specOf(row, cfg);
    for (const m of await mastersOf(ctx, row, bakes)) {
      const img = await readImage(m.file);
      const s = masterSpec(spec, m);
      const res = await processMaster(img, s, setsOf(row, cfg), cfg, { inputFile: m.file, tmpDir: P.tmp });
      results.push({ row, m, spec: s, res, hash: sha256(fs.readFileSync(m.file)), dh: res.cutout ? dhashTrimmed(res.cutout) : null, features: res.cutout && spec.kind === 'sprite' ? styleFeatures(res.cutout) : null });
      failures.push(...res.failures);
      warnings.push(...res.warnings);
    }
  }
  // 3. Duplicates across masters (exact hash or near-identical dHash) and category outliers.
  for (let i = 0; i < results.length; i++) for (let j = i + 1; j < results.length; j++) {
    const a = results[i], b = results[j];
    if (!a.dh || !b.dh || a.row.id === b.row.id) continue;
    const d = hamming(a.dh, b.dh);
    if (a.hash === b.hash || d <= cfg.limits.duplicateHamming) failures.push({ id: b.row.id, check: 'manifest: no duplicates', value: `${a.hash === b.hash ? 'same file as' : `dHash within ${d} bits of`} ${a.row.id}`, limit: `> ${cfg.limits.duplicateHamming} bits`, fix: 'The same image was ingested twice under two ids. Regenerate one of them.' });
  }
  for (const r of results.filter((x) => x.features && x.row.status !== 'approved')) {
    const peers = results.filter((x) => x.features && x.row.status === 'approved' && x.row.game === r.row.game && x.row.category === r.row.category);
    const out = outliers(r.features, peers.map((x) => x.features), cfg.limits.outlierZ);
    for (const o of out) (peers.length >= cfg.limits.outlierMinApproved ? failures : warnings).push({ id: r.row.id, check: `style: ${o.feature} like the approved ${r.row.category}`, value: `${o.value} (z ${o.z})`, limit: `|z| <= ${cfg.limits.outlierZ} vs median ${o.median} of ${peers.length}`, fix: 'Unlike the approved assets of its category; look at it next to them on the contact sheet.' });
  }
  // 4. Atlases per game: release builds pack approved rows only; development builds add candidates.
  // A row with any failed check is never packed: the game keeps its placeholder, and `validate`
  // (in npm run verify) then fails on the missing frame, so failing art cannot be shipped.
  const failedIds = new Set(failures.map((f) => f.id).filter(Boolean));
  const atlasReports = [];
  for (const game of Object.keys(cfg.games)) {
    const entries = [];
    for (const x of results) {
      if (x.row.game !== game || x.m.source !== x.row.source) continue;
      if (release ? x.row.status !== 'approved' : !['approved', 'candidate'].includes(x.row.status)) continue;
      if (failedIds.has(x.row.id)) continue;
      for (const set of x.res.sets) {
        entries.push({ id: x.row.id, frameId: x.m.frameId, set: set.name, group: pageGroup(x.row, cfg), img: set.img, kind: x.spec.kind, pivot: set.pivot, trimOffset: set.trimOffset, sourceSize: set.sourceSize, texelsPerMetre: set.texelsPerMetre, sizeMetres: x.row.sizeMetres, source: x.m.source, status: x.row.status, category: x.row.category });
      }
    }
    if (!entries.length) continue;
    const a = await buildAtlases(entries, game, cfg, P);
    failures.push(...a.failures);
    atlasReports.push({ game, pages: a.reports });
  }
  // 5. Contact sheets per game and category, image and code candidates side by side.
  const sheets = [];
  const byCat = new Map();
  for (const x of results) { const k = `${x.row.game}-${x.row.category}`; if (!byCat.has(k)) byCat.set(k, []); byCat.get(k).push(x); }
  for (const [k, list] of [...byCat.entries()].sort()) {
    const [game, category] = [list[0].row.game, list[0].row.category];
    const entries = list.filter((x) => x.res.sets.length).map((x) => ({
      id: x.m.frameId, source: x.m.source, version: x.m.version, img: x.res.sets[0].img, kind: x.spec.kind, view: x.spec.view, texelsPerMetre: x.res.sets[0].texelsPerMetre,
      failures: x.res.failures.map((f) => f.check), warnings: x.res.warnings.map((w) => w.check),
    }));
    if (!entries.length) continue;
    const cs = await contactSheet(entries, { game, category, date, cfg, canaries: named.canaries !== 'off' });
    const file = path.join(P.review, `${k}-${date}.png`);
    sheets.push(writeFileSafe(P, file, await toPng(cs.sheet)));
    sheets.push(writeFileSafe(P, path.join(P.review, `${k}-${date}-edges.png`), await toPng(await edgeSheet(entries, { game, category, date }))));
    writeFileSafe(P, path.join(P.tmp, 'review', `${k}-${date}.json`), JSON.stringify({ sheet: path.basename(file), order: cs.order, canaries: cs.key }, null, 2) + '\n');
  }
  printFailures(failures, warnings);
  const unpacked = [...new Set(results.filter((x) => failedIds.has(x.row.id) && ['approved', 'candidate'].includes(x.row.status)).map((x) => x.row.id))];
  if (unpacked.length) console.log(`\nNot packed (failed checks; the game keeps the placeholder, and verify fails until each is fixed, set back to placeholder or rejected): ${unpacked.join(', ')}`);
  console.log(`\n${results.length} masters processed, ${failures.length} failures, ${warnings.length} warnings; ${sheets.length} review sheets in art-src/_review/.`);
  writeRunReport(P, { date, mode: release ? 'release' : 'development', failures, warnings, assets: results.map((x) => ({ id: x.row.id, frame: x.m.frameId, source: x.m.source, report: x.res.report })), atlases: atlasReports, bake: bake.report });
  return failures.length ? 1 : 0;
}

export async function runValidate(named) {
  const ctx = load(named);
  const failures = [...manifestFailures(ctx.manifest, ctx.cfg, ctx.P), ...(await validateAtlases(ctx.P, ctx.manifest, ctx.cfg))];
  printFailures(failures);
  console.log(failures.length ? `${failures.length} failures.` : 'Manifest and committed atlases are valid.');
  return failures.length ? 1 : 0;
}

