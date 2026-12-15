// Small commands: status, prompt, ingest, bake.
import { load } from './context.mjs';
import { ArtError } from './args.mjs';
import { imagePrompt, recordPrompt, formatImagePrompt, moduleBrief } from './prompt.mjs';
import { ingest, status } from './ingest.mjs';
import { bakeRows } from './bake.mjs';
import { printFailures } from './report.mjs';

export async function runStatus(named) {
  const ctx = load(named);
  const s = status(ctx);
  const keys = Object.keys(s.by).sort();
  if (!keys.length) console.log('The manifest is empty.');
  for (const k of keys) console.log(`${k} (${s.by[k].length}): ${s.by[k].join(', ')}`);
  for (const m of s.missing) console.log(`missing master  ${m}`);
  for (const m of s.unbaked) console.log(`code row        ${m}`);
  if (s.last) {
    console.log(`\nLast run ${s.last.date} (${s.last.mode}): ${s.last.failures.length} failures, ${(s.last.warnings || []).length} warnings.`);
    printFailures(s.last.failures.slice(0, 40));
    if (s.last.failures.length > 40) console.log(`  ... and ${s.last.failures.length - 40} more in tmp/art-report.json`);
  } else console.log('\nNo run recorded yet (tmp/art-report.json).');
  return 0;
}

export async function runPrompt(named) {
  const ctx = load(named);
  const row = ctx.manifest.assets.find((r) => r.id === named.id);
  if (!row) throw new ArtError(`No manifest row "${named.id}". Add a placeholder row first.`);
  if (row.source === 'code') { console.log(moduleBrief(row, ctx)); return 0; }
  const p = imagePrompt(row, ctx);
  recordPrompt(ctx.P, p);
  console.log(formatImagePrompt(p));
  return 0;
}

export async function runIngest(named) {
  if (!named.id || !named.from) throw new ArtError('ingest needs id=<id> from=<file>.');
  const ctx = load(named);
  const r = await ingest(ctx, named);
  console.log(`ingested ${named.id} as art-src/masters/${r.file}`);
  console.log(`  sha256 ${r.sha256}`);
  console.log(`  ${r.pixels.w}x${r.pixels.h}, alpha channel ${r.pixels.alpha ? 'yes' : 'no'}, C2PA manifest ${r.c2pa.present ? `present${r.c2pa.generator ? ` (${r.c2pa.generator})` : ''}` : 'not found'}`);
  for (const n of r.notes) console.log(`  ${n}`);
  console.log(`  next: node tools/art/run.mjs check id=${named.id}`);
  return 0;
}

export async function runBake(named) {
  const ctx = load(named);
  const rows = named.id === 'all' || !named.id ? ctx.manifest.assets.filter((r) => r.module && r.status !== 'rejected') : ctx.manifest.assets.filter((r) => r.id === named.id);
  if (!rows.length) throw new ArtError(named.id ? `No row "${named.id}" with a module.` : 'No code rows in the manifest.');
  const res = await bakeRows(ctx, rows, named);
  for (const r of res.report) {
    if (r.reused) { console.log(`${r.id}: masters for this module hash exist; reused (force=1 to rebake and compare)`); continue; }
    console.log(`${r.id}: baked with ${r.browser} (${r.gl})`);
    for (const v of r.views) console.log(`  ${v.view}: ${v.size.w}x${v.size.h} texels, pivot ${v.pivot.x},${v.pivot.y}, ${v.triangles} triangles in ${v.meshes} meshes, materials ${v.materials.join(', ')}, deterministic ${v.deterministic}`);
  }
  printFailures(res.failures);
  return res.failures.length ? 1 : 0;
}
