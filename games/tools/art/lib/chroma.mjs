// Chroma route (design and thresholds from the edges research, keyer "K2", which measured an alpha
// error of 0.0014 against ground truth where a global soft matte measured 0.044):
//  1. per-pixel background plate (plate.mjs);
//  2. raw matte: colour difference against the plate (saturated keys) or distance (grey keys);
//  3. background = key-like regions connected to the border, plus enclosed regions that match the
//     plate closely (bus windows, spoke gaps) - never interior colours that merely resemble the key;
//  4. soft alpha only within a 2 px band of accepted background; no erosion, no feathering;
//  5. unmix against the plate, decontaminate edge colour from the interior, despill the edge zone;
//  6. remove a generator's shadow on the backdrop as an explicit, counted repair.
import { create } from './raster.mjs';
import { bfsDistance, floodFromBorder, label } from './grid.mjs';
import { estimatePlate } from './plate.mjs';

export { estimatePlate };

export function chromaKey(img, cfg, pe = estimatePlate(img, cfg)) {
  const { w, h, data } = img, n = w * h, K = pe.plate, diff = pe.mode === 'difference', rule = pe.rule;
  const lo = cfg.matteLow, hi = cfg.matteHigh;
  const araw = new Float32Array(n), confident = new Uint8Array(n), shadowOnly = new Uint8Array(n);
  const kv = (i) => Math.max(K[i * 3], K[i * 3 + 1], K[i * 3 + 2]);
  for (let i = 0; i < n; i++) {
    const p = i * 4, r = data[p], g = data[p + 1], b = data[p + 2];
    if (diff) {
      const sK = rule.s(K[i * 3], K[i * 3 + 1], K[i * 3 + 2]), s = rule.s(r, g, b);
      araw[i] = sK > 0 ? Math.max(0, Math.min(1, 1 - s / sK)) : 1;
      const mx = Math.max(r, g, b);
      // A shadow cast on the backdrop keeps the key's chromaticity at a lower value.
      const shadowed = mx > 0 && sK > 0 && s / mx >= cfg.shadowChromaFrac * (sK / kv(i)) && mx >= cfg.shadowMinValue * kv(i);
      confident[i] = araw[i] < lo || shadowed ? 1 : 0;
      shadowOnly[i] = shadowed && araw[i] >= lo ? 1 : 0;
    } else {
      const d = Math.hypot(r - K[i * 3], g - K[i * 3 + 1], b - K[i * 3 + 2]);
      araw[i] = Math.min(1, d / (pe.distanceThreshold * 4));
      confident[i] = d <= pe.distanceThreshold ? 1 : 0;
    }
  }
  const outer = floodFromBorder(confident, w, h);
  const enclosed = new Uint8Array(n);
  for (let i = 0; i < n; i++) enclosed[i] = confident[i] && !outer[i] ? 1 : 0;
  const enc = label(enclosed, w, h, false);
  // Clean share is judged over the region's pixels that are not merely shadowed key: shadowed key
  // is key-chromatic by definition (a shadow inside a wheel), and an anti-aliased spoke edge can
  // look like it, but neither is subject colour.
  const clean = new Float64Array(enc.count + 1), shade = new Float64Array(enc.count + 1);
  const cleanMax = diff ? cfg.holeAlphaRawMax : 0.125;
  for (let i = 0; i < n; i++) { const l = enc.labels[i]; if (!l) continue; if (araw[i] < cleanMax) clean[l]++; else if (shadowOnly[i]) shade[l]++; }
  const accept = new Uint8Array(enc.count + 1);
  const holes = { accepted: 0, acceptedArea: 0, kept: 0, keptArea: 0, keptLargest: null };
  for (let l = 1; l <= enc.count; l++) {
    const s = enc.stats[l], frac = clean[l] / Math.max(1, s.area - shade[l]);
    if (s.area >= cfg.holeMinArea && frac > cfg.holeCleanFrac) { accept[l] = 1; holes.accepted++; holes.acceptedArea += s.area; }
    else {
      holes.kept++; holes.keptArea += s.area;
      if (!holes.keptLargest || s.area > holes.keptLargest.area) holes.keptLargest = { area: s.area, cleanFrac: +frac.toFixed(2), bbox: s.bbox };
    }
  }
  const bg = new Uint8Array(n);
  let bgCount = 0;
  for (let i = 0; i < n; i++) { bg[i] = outer[i] || accept[enc.labels[i]] ? 1 : 0; bgCount += bg[i]; }

  const B = cfg.matteBandPx;
  const { dist: dBg } = bfsDistance(bg, w, h, B + cfg.despillExtraPx + 3);
  const alpha = new Float32Array(n);
  let bandPx = 0;
  for (let i = 0; i < n; i++) {
    if (bg[i]) { alpha[i] = araw[i] < lo ? 0 : Math.max(0, Math.min(1, (araw[i] - lo) / (hi - lo))); continue; }
    if (dBg[i] > B) { alpha[i] = 1; continue; }
    bandPx++;
    alpha[i] = diff ? Math.max(0, Math.min(1, (araw[i] - lo) / (hi - lo))) : lineAlpha(img, K, i, bg, dBg, cfg.matteRefRadius, pe.distanceThreshold);
  }
  // Interior colour propagated outward from solid pixels at least 2 px inside the band.
  const solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) solid[i] = !bg[i] && dBg[i] > B + 1 && alpha[i] >= 0.98 ? 1 : 0;
  const { src: inner } = bfsDistance(solid, w, h, B + cfg.despillExtraPx + 6, true);
  const out = create(w, h), o = out.data;
  let decont = 0;
  for (let i = 0; i < n; i++) {
    const a = alpha[i], p = i * 4;
    if (a <= 0) continue;
    let r = data[p], g = data[p + 1], b = data[p + 2];
    if (a < 1) {
      // Unmix with the raw matte where it exists: it is exact for neutral outlines, while the
      // remapped alpha (lo..hi stretched to 0..1) over-estimates mid values and leaves key tint.
      const au = diff ? Math.max(0.004, Math.min(1, araw[i])) : a;
      if (au >= 0.004) { r = (r - (1 - au) * K[i * 3]) / au; g = (g - (1 - au) * K[i * 3 + 1]) / au; b = (b - (1 - au) * K[i * 3 + 2]) / au; }
      if (a < 0.98 && inner[i] >= 0) {
        const q = inner[i] * 4, wgt = Math.min(1, 1.5 * (1 - a));
        r = r * (1 - wgt) + data[q] * wgt; g = g * (1 - wgt) + data[q + 1] * wgt; b = b * (1 - wgt) + data[q + 2] * wgt;
        decont++;
      }
    }
    o[p] = Math.max(0, Math.min(255, Math.round(r))); o[p + 1] = Math.max(0, Math.min(255, Math.round(g))); o[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
    o[p + 3] = Math.round(a * 255);
  }
  // Generator shadow left on the backdrop: dark, partial, away from the solid core. Removed and counted.
  const core = new Uint8Array(n);
  for (let i = 0; i < n; i++) core[i] = alpha[i] >= 0.95 && !bg[i] ? 1 : 0;
  const { dist: dCore } = bfsDistance(core, w, h, cfg.shadowCoreDistPx + 1, true);
  let shadowRemoved = 0;
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (o[p + 3] > 0 && o[p + 3] < 230 && Math.max(o[p], o[p + 1], o[p + 2]) < cfg.shadowMaxF && dCore[i] > cfg.shadowCoreDistPx) { o[p + 3] = 0; shadowRemoved++; }
  }
  const spill = diff ? despill(out, dBg, bg, inner, rule, cfg) : { applied: false, reason: 'grey backdrop has no spill hue' };
  let snappedLow = 0, snappedHigh = 0;
  for (let i = 3; i < o.length; i += 4) {
    if (o[i] > 0 && o[i] <= cfg.snapLow) { o[i] = 0; snappedLow++; } else if (o[i] < 255 && o[i] >= cfg.snapHigh) { o[i] = 255; snappedHigh++; }
  }
  // Key collision: subject colours the key cannot tell from backdrop (pink and purple under magenta).
  let coreN = 0, coreHit = 0, edgeN = 0, edgeHit = 0;
  for (let i = 0; i < n; i++) {
    if (bg[i]) continue;
    if (dBg[i] > B + 1 && alpha[i] >= 1) { coreN++; if (diff && araw[i] < cfg.collisionAlphaRaw) coreHit++; }
    if (dBg[i] === 1 && inner[i] >= 0) { edgeN++; if (diff && araw[inner[i]] < cfg.collisionAlphaRaw) edgeHit++; }
  }
  return {
    img: out,
    report: {
      route: 'chroma', mode: pe.mode, key: pe.key, offNominal: pe.offNominal, plateRange: pe.plateRange, noiseRms: pe.noiseRms,
      borderKeyLike: pe.borderKeyLike, flat: pe.flat, backgroundPx: bgCount, holes, matteBandPx: bandPx, decontaminatedPx: decont,
      shadowRemovedPx: shadowRemoved, despill: spill, snappedLow, snappedHigh,
      collision: { coreFraction: coreN ? +(coreHit / coreN).toFixed(5) : 0, edgeFraction: edgeN ? +(edgeHit / edgeN).toFixed(5) : 0 },
    },
    alphaRaw: araw,
  };
}

// Distance mode inside the band: alpha from the colour line between the plate and the nearby
// interior colour that best explains this pixel as a mix (smallest residual).
function lineAlpha(img, K, i, bg, dBg, R, minRef) {
  const { w, h, data } = img, x = i % w, y = (i - x) / w, p = i * 4, db = dBg[i];
  const cr = data[p] - K[i * 3], cg = data[p + 1] - K[i * 3 + 1], cb = data[p + 2] - K[i * 3 + 2];
  let bestRes = Infinity, bestA = 1;
  for (let dy = -R; dy <= R; dy++) {
    const yy = y + dy;
    if (yy < 0 || yy >= h) continue;
    for (let dx = -R; dx <= R; dx++) {
      const xx = x + dx;
      if (xx < 0 || xx >= w || (dx === 0 && dy === 0)) continue;
      const q = yy * w + xx;
      if (bg[q] || dBg[q] < db) continue;
      const fr = data[q * 4] - K[i * 3], fg = data[q * 4 + 1] - K[i * 3 + 1], fb = data[q * 4 + 2] - K[i * 3 + 2];
      const ff = fr * fr + fg * fg + fb * fb;
      if (ff < 4 * minRef * minRef) continue;
      const a = Math.max(0, Math.min(1, (cr * fr + cg * fg + cb * fb) / ff));
      const res = (cr - a * fr) ** 2 + (cg - a * fg) ** 2 + (cb - a * fb) ** 2;
      if (res < bestRes - 1e-6 || (Math.abs(res - bestRes) <= 1e-6 && a > bestA)) { bestRes = res; bestA = a; }
    }
  }
  return bestA;
}

// Despill in the edge zone only: limit the key's dominant channels to what the interior colour
// carries, so magenta light on an outline goes without greying genuinely pink edges further in.
function despill(out, dBg, bg, inner, rule, cfg) {
  const { w, h, data: o } = out;
  const zone = cfg.matteBandPx + cfg.despillExtraPx;
  let fixed = 0, before = 0, after = 0, zonePx = 0;
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    if (bg[i] || o[p + 3] === 0 || dBg[i] > zone || inner[i] < 0) continue;
    zonePx++;
    const q = inner[i] * 4;
    const allowed = Math.max(0, rule.s(o[q], o[q + 1], o[q + 2]));
    const s = rule.s(o[p], o[p + 1], o[p + 2]);
    before += Math.max(0, s - allowed);
    if (s > allowed + cfg.despillMargin) {
      const cut = s - allowed - cfg.despillMargin;
      for (const c of rule.hi) o[p + c] = Math.max(0, o[p + c] - cut);
      fixed++;
    }
    after += Math.max(0, rule.s(o[p], o[p + 1], o[p + 2]) - allowed);
  }
  return { applied: true, zonePx, pixelsFixed: fixed, meanExcessBefore: zonePx ? +(before / zonePx).toFixed(2) : 0, meanExcessAfter: zonePx ? +(after / zonePx).toFixed(2) : 0 };
}
