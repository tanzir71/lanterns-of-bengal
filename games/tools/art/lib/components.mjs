// Connected shapes on the extracted alpha: the main object, specks (removed, counted), detached
// parts that belong to the object (kept only under an explicit merge rule, reported), second objects
// (failure) and holes (transparent regions enclosed by the object, reported).
import { clone } from './raster.mjs';
import { alphaMask, bfsDistance, floodFromBorder, label } from './grid.mjs';

export function analyseComponents(img, cfg, merge = {}) {
  const { w, h } = img;
  const n = w * h;
  const mask = alphaMask(img, cfg.componentAlpha);
  const { labels, count, stats } = label(mask, w, h, true);
  if (count === 0) return { img: clone(img), report: { empty: true, components: 0 } };
  let main = 1;
  for (let l = 2; l <= count; l++) if (stats[l].area > stats[main].area) main = l;
  const mainArea = stats[main].area, mb = stats[main].bbox;
  const diag = Math.hypot(mb.w, mb.h);
  const speckMax = Math.max(cfg.speckMinPx, mainArea * cfg.speckFrac);
  const gap = merge.gapPx !== undefined ? merge.gapPx : Math.max(cfg.mergeGapMinPx, Math.round(diag * cfg.mergeGapFrac));
  const mainMask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mainMask[i] = labels[i] === main ? 1 : 0;
  const { dist } = bfsDistance(mainMask, w, h, Math.max(gap, cfg.speckKeepNearPx) + 1, true);
  const minDist = new Float64Array(count + 1).fill(Infinity);
  for (let i = 0; i < n; i++) { const l = labels[i]; if (l && dist[i] < minDist[l]) minDist[l] = dist[i]; }

  const role = new Uint8Array(count + 1); // 0 main, 1 speck, 2 merged, 3 second object, 4 fragment
  const specks = [], merged = [], others = [];
  for (let l = 1; l <= count; l++) {
    if (l === main) continue;
    const s = stats[l], md = minDist[l] === Infinity ? null : minDist[l] - 1;
    if (s.area < speckMax && (md === null || md > cfg.speckKeepNearPx)) { role[l] = 1; specks.push(s.area); continue; }
    if (md !== null && md <= gap) { role[l] = 2; merged.push({ area: s.area, gapPx: md, bbox: s.bbox }); continue; }
    role[l] = s.area >= mainArea * cfg.secondObjectFrac ? 3 : 4;
    others.push({ kind: role[l] === 3 ? 'second object' : 'detached fragment', area: s.area, ratio: +(s.area / mainArea).toFixed(4), bbox: s.bbox, gapPx: md });
  }
  // Explicit repair: specks are cleared, and so is faint alpha around them.
  const out = clone(img);
  let speckPx = 0;
  if (specks.length) {
    const speckMask = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (role[labels[i]] === 1) speckMask[i] = 1;
    const near = bfsDistance(speckMask, w, h, 1, true).dist;
    const keep = bfsDistance(mainMask, w, h, 2, true).dist;
    for (let i = 0; i < n; i++) {
      if (near[i] <= 1 && keep[i] > 2 && labels[i] !== main && role[labels[i]] !== 2) {
        if (out.data[i * 4 + 3]) speckPx++;
        out.data[i * 4 + 3] = 0;
      }
    }
  }
  // Holes: transparent regions the border flood cannot reach.
  const clear = new Uint8Array(n);
  const solidNow = alphaMask(out, cfg.componentAlpha);
  for (let i = 0; i < n; i++) clear[i] = solidNow[i] ? 0 : 1;
  const outside = floodFromBorder(clear, w, h);
  const holeMask = new Uint8Array(n);
  for (let i = 0; i < n; i++) holeMask[i] = clear[i] && !outside[i] ? 1 : 0;
  const hl = label(holeMask, w, h, false);
  let holeArea = 0, largestHole = 0;
  for (let l = 1; l <= hl.count; l++) { holeArea += hl.stats[l].area; largestHole = Math.max(largestHole, hl.stats[l].area); }
  const sorted = [...stats.slice(1)].sort((a, b) => b.area - a.area);
  return {
    img: out,
    report: {
      components: count, mainArea, mainBbox: mb,
      secondLargestRatio: sorted.length > 1 ? +(sorted[1].area / mainArea).toFixed(4) : 0,
      specksRemoved: specks.length, speckPixelsCleared: speckPx, speckMaxArea: Math.round(speckMax),
      merged, mergeGapPx: gap, others,
      holes: hl.count, holeArea, largestHole,
    },
  };
}
