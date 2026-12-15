// check: one image through alpha and every measurement, a readable report, and a proof image in
// tmp/ (cut-out over mid-grey, night blue and white, plus the alpha channel).
import fs from 'node:fs';
import path from 'node:path';
import { load } from './context.mjs';
import { readImage } from './raster.mjs';
import { processMaster } from './process.mjs';
import { checkProof } from './contact.mjs';
import { toPng } from './draw.mjs';
import { writeFileSafe } from './paths.mjs';
import { ArtError, fmt } from './args.mjs';
import { printFailures, summarise } from './report.mjs';
import { specOf, setsOf, mastersOf, masterSpec } from './build.mjs';
import { bakeRows, bakedFor } from './bake.mjs';

export async function runCheck(named) {
  const ctx = load(named);
  const { P, cfg } = ctx;
  let jobs = [];
  if (named.id) {
    const row = ctx.manifest.assets.find((r) => r.id === named.id);
    if (!row) throw new ArtError(`No manifest row "${named.id}".`);
    // Code rows bake first (reusing fresh masters); bake failures count like check failures.
    const bake = row.module ? await bakeRows(ctx, [row], named) : { failures: [], baked: [] };
    if (bake.failures.length) { printFailures(bake.failures, []); return 1; }
    for (const m of await mastersOf(ctx, row, bakedFor(bake))) jobs.push({ file: m.file, spec: masterSpec(specOf(row, cfg), m), sets: setsOf(row, cfg), label: m.frameId + (m.source === 'image' ? '' : `-${m.source}`) });
    if (!jobs.length) throw new ArtError(`${row.id} has no master on this machine${row.file ? ` (${row.file})` : ''}. Ingest one first.`);
  } else if (named.from) {
    if (!fs.existsSync(named.from)) throw new ArtError(`Nothing at from=${named.from}.`);
    const view = named.view || 'side';
    if (!['side', 'top', 'tile'].includes(view)) throw new ArtError('view= is side, top or tile.');
    const kind = named.kind || (view === 'tile' ? 'tile' : 'sprite');
    const size = named.size ? named.size.split('x').map(Number) : null;
    const sizeMetres = size ? (view === 'side' || kind === 'strip' ? { length: size[0], height: size[1] } : { width: size[0], length: size[1] }) : {};
    const tpm = Number(named.texels || (view === 'side' ? cfg.games.scroller.texelsPerMetre : cfg.games.openworld.texelsPerMetre));
    jobs.push({ file: named.from, spec: { id: path.basename(named.from), view: view === 'tile' ? 'tile' : view, kind, category: named.category || 'prop', sizeMetres, alphaRoute: named.route || 'auto', symmetric: named.symmetric === '1' }, sets: size ? [{ name: 'check', texelsPerMetre: tpm }] : [], label: path.basename(named.from) });
  } else throw new ArtError('check needs id=<id> or from=<file> view=side|top|tile [size=<metres>x<metres>].');
  let bad = 0;
  for (const j of jobs) {
    const img = await readImage(j.file);
    const res = await processMaster(img, j.spec, j.sets, cfg, { inputFile: j.file, tmpDir: P.tmp, allowNonFlat: named.allowNonFlat === '1' });
    console.log(`\n${j.label}: ${img.w}x${img.h}, view ${j.spec.view}, kind ${j.spec.kind}`);
    for (const l of summarise(res.report)) console.log(`  ${l}`);
    printFailures(res.failures, res.warnings);
    console.log(res.failures.length ? `  ${res.failures.length} check(s) failed.` : '  All checks passed.');
    const lines = summarise(res.report).map((t) => ({ text: t }));
    for (const f of res.failures) lines.push({ text: `FAIL ${f.check}: ${fmt(f.value)} (limit ${f.limit})`, bad: true });
    const proof = await checkProof(res.cutout || img, `${j.label}  ${res.failures.length ? 'FAIL' : 'PASS'}`, lines, cfg);
    const out = writeFileSafe(P, path.join(P.tmp, `check-${j.label.replace(/\.(png|webp|jpe?g)$/i, '').replace(/[^a-z0-9.-]+/gi, '_')}.png`), await toPng(proof));
    console.log(`  proof: ${out}`);
    if (res.failures.length) bad++;
  }
  return bad ? 1 : 0;
}
