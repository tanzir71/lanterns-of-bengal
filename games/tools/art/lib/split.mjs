// split: cut a sheet into objects by connected shapes on the extracted alpha (the boy's parts
// sheet; reference crops from the prototype's sheets). Never typed rectangles. The one merge rule
// is explicit and reported: shapes closer than merge= texels (default 2, a dilation) are one
// object, so a lantern flame or a wheel stays with its body. Fragments below min= of the largest
// object's area are rejected and counted.
import fs from 'node:fs';
import path from 'node:path';
import { load } from './context.mjs';
import { readImage, crop, encodePng } from './raster.mjs';
import { detectRoute, extractAlpha } from './alpha.mjs';
import { alphaMask, bfsDistance, label } from './grid.mjs';
import { partialBand, keyHueSpill } from './quality.mjs';
import { edgeQuality } from './measure.mjs';
import { writeFileSafe } from './paths.mjs';
import { ArtError } from './args.mjs';

export async function splitSheet(img, cfg, opts = {}) {
  const det = detectRoute(img, cfg.alpha);
  const route = opts.route || (det.route === 'external' ? 'chroma' : det.route);
  const ex = await extractAlpha(img, route, cfg.alpha, { plate: det.plate, why: det.why });
  const a = ex.img, { w, h } = a;
  const solidAlpha = opts.solidAlpha ?? cfg.split.solidAlpha;
  const solid = alphaMask(a, solidAlpha);
  const mergePx = opts.mergePx ?? cfg.split.mergePx;
  // Merge rule: dilate the solid mask by mergePx, label, and give each pixel the label of its region.
  const grown = mergePx > 0 ? bfsDistance(solid, w, h, mergePx, true).dist.map((d) => (d <= mergePx ? 1 : 0)) : solid;
  const lab = label(Uint8Array.from(grown), w, h, true);
  const largest = Math.max(1, ...lab.stats.slice(1).map((s) => s.area));
  const minArea = Math.max(cfg.split.minPx, largest * (opts.minFrac ?? cfg.split.minFrac));
  const objects = [], rejected = [];
  for (let l = 1; l <= lab.count; l++) {
    // Real (undilated) solid pixels and pieces in this region.
    let area = 0;
    const st = lab.stats[l];
    for (let y = st.bbox.y; y < st.bbox.y + st.bbox.h; y++) for (let x = st.bbox.x; x < st.bbox.x + st.bbox.w; x++) { const i = y * w + x; if (lab.labels[i] === l && solid[i]) area++; }
    if (area < minArea) { rejected.push({ area, bbox: st.bbox }); continue; }
    objects.push({ label: l, area, bbox: st.bbox, cx: st.cx, cy: st.cy });
  }
  const sub = label(solid, w, h, true);
  for (const o of objects) {
    const seen = new Set();
    for (let i = 0; i < w * h; i++) if (lab.labels[i] === o.label && sub.labels[i]) seen.add(sub.labels[i]);
    o.mergedShapes = seen.size;
  }
  objects.sort((p, q) => p.bbox.y - q.bbox.y || p.bbox.x - q.bbox.x);
  const m = cfg.split.marginPx, crops = [];
  for (const o of objects) {
    const b = o.bbox;
    const c = crop(a, b.x - m, b.y - m, b.w + 2 * m, b.h + 2 * m);
    // Clear pixels of other objects that fall inside this box.
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
      const X = x + b.x - m, Y = y + b.y - m;
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const l = lab.labels[Y * w + X];
      if (l !== o.label) c.data[(y * c.w + x) * 4 + 3] = 0;
    }
    crops.push(c);
  }
  const keys = ex.report.key && ex.report.mode === 'difference' ? [ex.report.key] : [];
  return {
    alpha: ex.report, route, routeWhy: det.why, mergePx, solidAlpha, minArea: Math.round(minArea), objects, rejected, crops,
    edges: { ...edgeQuality(a, keys, cfg.measure), partialRatio: partialBand(a).ratio, keyHueSpill: keyHueSpill(a, keys, cfg.measure).fraction },
    cutout: a,
  };
}

export async function runSplit(named) {
  const { P, cfg } = load(named);
  if (!named.from || !fs.existsSync(named.from)) throw new ArtError(`split needs from=<sheet> (got ${named.from}).`);
  if (!named.out) throw new ArtError('split needs out=<dir> under art-src/ or tmp/, e.g. out=art-src/masters/_refs/legacy (git-ignored).');
  const outDir = path.resolve(P.root, named.out);
  const img = await readImage(named.from);
  const res = await splitSheet(img, cfg, { route: named.route, mergePx: named.merge !== undefined ? +named.merge : undefined, minFrac: named.min !== undefined ? +named.min : undefined, solidAlpha: named.solid !== undefined ? +named.solid : undefined });
  const base = path.basename(named.from).replace(/\.[^.]+$/, '');
  const list = [];
  for (let k = 0; k < res.crops.length; k++) {
    const name = `${base}-${String(k + 1).padStart(2, '0')}.png`;
    writeFileSafe(P, path.join(outDir, name), await encodePng(res.crops[k]));
    const o = res.objects[k];
    list.push({ file: name, bbox: o.bbox, area: o.area, mergedShapes: o.mergedShapes });
  }
  const summary = { sheet: path.basename(named.from), size: { w: img.w, h: img.h }, route: res.route, why: res.routeWhy, alpha: res.alpha, mergeRule: `shapes (alpha >= ${res.solidAlpha}) within ${res.mergePx} texels are one object`, minArea: res.minArea, objects: list, rejected: res.rejected.length, rejectedArea: res.rejected.reduce((s, r) => s + r.area, 0), edges: res.edges };
  writeFileSafe(P, path.join(outDir, `${base}.split.json`), JSON.stringify(summary, null, 2) + '\n');
  console.log(`${summary.sheet}: route ${res.route} (${res.routeWhy})`);
  console.log(`  ${list.length} objects, ${summary.rejected} fragments rejected (${summary.rejectedArea} px), merge rule: ${summary.mergeRule}`);
  console.log(`  edges: partial/perimeter ${res.edges.partialRatio}, key residue ${res.edges.residueFraction}, key-hue spill ${res.edges.keyHueSpill}, halo ${res.edges.haloLuma}`);
  console.log(`  written to ${outDir}`);
  return 0;
}
