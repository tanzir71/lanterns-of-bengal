// Checks added from the consistency research (Bengal asset pipeline hardening, consistency note):
// partial-alpha band ratio, skirt below the foot-line, glow brightness, key-hue spill in Oklab,
// straight cuts, top-down symmetry, 128-bit dHash, tile lighting drift and per-category outliers.
import { oklab, hueDeg, hueDiff } from './oklab.mjs';
import { bfsDistance, median } from './grid.mjs';
import { alphaBounds, crop } from './raster.mjs';

// Partial pixels (alpha 1..254) per perimeter pixel (alpha >= 128 with a 4-neighbour below 128).
// Research calibration on synthetic discs: clean 0.58, soft drop shadow 14.7, glow 41 to 162.
export function partialBand(img) {
  const { w, h, data } = img;
  let partial = 0, perim = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = data[(y * w + x) * 4 + 3];
    if (a > 0 && a < 255) partial++;
    if (a >= 128) {
      const lo = (xx, yy) => xx < 0 || yy < 0 || xx >= w || yy >= h || data[(yy * w + xx) * 4 + 3] < 128;
      if (lo(x - 1, y) || lo(x + 1, y) || lo(x, y - 1) || lo(x, y + 1)) perim++;
    }
  }
  return { partialPx: partial, perimeterPx: perim, ratio: perim ? +(partial / perim).toFixed(3) : 0 };
}

// Side view: any alpha below the lowest opaque row is a painted shadow or ground skirt.
export function skirt(img, baseline) {
  const { w, h, data } = img;
  let below = 0, opaque = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = data[(y * w + x) * 4 + 3];
    if (a >= 128) opaque++;
    if (y > baseline && a > 0) below++;
  }
  return { belowPx: below, fraction: opaque ? +(below / opaque).toFixed(5) : 0 };
}

// Partial pixels much brighter than the body are a baked glow (a lantern halo).
export function glowLightness(img) {
  const d = img.data;
  let pL = 0, pN = 0, bL = 0, bN = 0;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (!a) continue;
    const L = oklab(d[i], d[i + 1], d[i + 2])[0];
    if (a === 255) { bL += L; bN++; } else if (a < 200) { pL += L; pN++; }
  }
  return { partialMeanL: pN ? +(pL / pN).toFixed(4) : 0, bodyMeanL: bN ? +(bL / bN).toFixed(4) : 0, excessL: pN && bN ? +(pL / pN - bL / bN).toFixed(4) : 0 };
}

// Edge-band pixels whose Oklab hue sits within maxHue degrees of the key's hue, with real chroma.
export function keyHueSpill(img, keys, cfg) {
  const { w, h, data } = img, n = w * h;
  const clear = new Uint8Array(n);
  for (let i = 0; i < n; i++) clear[i] = data[i * 4 + 3] === 0 ? 1 : 0;
  const { dist } = bfsDistance(clear, w, h, cfg.spillBandPx + 1, true);
  const keyHues = keys.map((K) => { const [, a, b] = oklab(K[0], K[1], K[2]); return hueDeg(a, b); });
  let band = 0, spill = 0;
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (!data[p + 3] || dist[i] > cfg.spillBandPx) continue;
    band++;
    const [, a, b] = oklab(data[p], data[p + 1], data[p + 2]);
    if (Math.hypot(a, b) <= cfg.spillMinChroma) continue;
    const hh = hueDeg(a, b);
    if (keyHues.some((kh) => hueDiff(hh, kh) <= cfg.spillMaxHueDeg)) spill++;
  }
  return { bandPx: band, spillPx: spill, fraction: band ? +(spill / band).toFixed(5) : 0 };
}

// Longest run of solid pixels along each side of the alpha bounds, as a share of that side:
// a straight cut through the subject (a crop) shows as a long run.
export function straightCuts(img, b) {
  const { w, data } = img;
  const run = (len, at) => { let best = 0, cur = 0; for (let k = 0; k < len; k++) { if (at(k) >= 200) { cur++; if (cur > best) best = cur; } else cur = 0; } return best / len; };
  const A = (x, y) => data[(y * w + x) * 4 + 3];
  return {
    top: +run(b.w, (k) => A(b.x + k, b.y)).toFixed(3),
    bottom: +run(b.w, (k) => A(b.x + k, b.y + b.h - 1)).toFixed(3),
    left: +run(b.h, (k) => A(b.x, b.y + k)).toFixed(3),
    right: +run(b.h, (k) => A(b.x + b.w - 1, b.y + k)).toFixed(3),
  };
}

// Top-down symmetric objects: principal-axis angle from vertical, and mask IoU with its mirror
// about the vertical line through the centroid.
export function symmetry(img) {
  const { w, h, data } = img;
  let n = 0, sx = 0, sy = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] >= 128) { n++; sx += x; sy += y; }
  if (!n) return null;
  const cx = sx / n, cy = sy / n;
  let xx = 0, yy = 0, xy = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] >= 128) { xx += (x - cx) ** 2; yy += (y - cy) ** 2; xy += (x - cx) * (y - cy); }
  // Major-axis angle from +x; a nose-up object's major axis is vertical (90 degrees).
  const theta = 0.5 * Math.atan2(2 * xy, xx - yy);
  const axisFromVertical = 90 - Math.abs((theta * 180) / Math.PI);
  let inter = 0, uni = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = data[(y * w + x) * 4 + 3] >= 128;
    const mx = Math.round(2 * cx - x);
    const b = mx >= 0 && mx < w && data[(y * w + mx) * 4 + 3] >= 128;
    if (a && b) inter++;
    if (a || b) uni++;
  }
  return { axisFromVerticalDeg: +axisFromVertical.toFixed(2), mirrorIoU: +(inter / uni).toFixed(4) };
}

// 128-bit difference hash (row and column gradients of a 9x9 luminance thumbnail over mid-grey).
// Catches re-encodes, shifts and rescales; cannot see a different pose or a mirror (research E2).
export function dhash(img) {
  const { w, h, data } = img;
  const t = new Float64Array(81), cnt = new Float64Array(81);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (y * w + x) * 4, a = data[p + 3] / 255;
    const L = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) * a + 128 * (1 - a);
    const k = Math.min(8, Math.floor((y * 9) / h)) * 9 + Math.min(8, Math.floor((x * 9) / w));
    t[k] += L; cnt[k]++;
  }
  for (let k = 0; k < 81; k++) t[k] /= cnt[k] || 1;
  let bits = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += t[y * 9 + x + 1] > t[y * 9 + x] ? '1' : '0';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += t[(y + 1) * 9 + x] > t[y * 9 + x] ? '1' : '0';
  let hex = '';
  for (let i = 0; i < 128; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}

// Hash of the trimmed cut-out, so the same object placed differently in its master still matches.
export function dhashTrimmed(img) {
  const b = alphaBounds(img, 128);
  return dhash(b ? crop(img, b.x, b.y, b.w, b.h) : img);
}

export function hamming(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1; } }
  return d;
}

// Tiles: lighting drift as the total change of a plane fitted to Oklab L over a 32x32 grid.
export function lightingDrift(img, kind) {
  const { w, h, data } = img, G = 32;
  const cells = [];
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    let s = 0, c = 0;
    for (let y = Math.floor((gy * h) / G); y < Math.floor(((gy + 1) * h) / G); y++) for (let x = Math.floor((gx * w) / G); x < Math.floor(((gx + 1) * w) / G); x++) {
      const p = (y * w + x) * 4; if (data[p + 3] < 128) continue;
      s += oklab(data[p], data[p + 1], data[p + 2])[0]; c++;
    }
    if (c) cells.push([gx / (G - 1) - 0.5, gy / (G - 1) - 0.5, s / c]);
  }
  // Least squares for L = a + bx*x + by*y, centred on the means of the cells actually used
  // (transparent cells are skipped, so the grid's own centre is not the data's centre).
  const n = cells.length || 1, mean = [0, 1, 2].map((k) => cells.reduce((t, c) => t + c[k], 0) / n);
  let sxx = 0, syy = 0, sxy = 0, sxl = 0, syl = 0;
  for (const c of cells) { const x = c[0] - mean[0], y = c[1] - mean[1], L = c[2] - mean[2]; sxx += x * x; syy += y * y; sxy += x * y; sxl += x * L; syl += y * L; }
  const det = sxx * syy - sxy * sxy || 1;
  const bx = (sxl * syy - syl * sxy) / det, by = (syl * sxx - sxl * sxy) / det;
  return { acrossX: +Math.abs(bx).toFixed(4), acrossY: +Math.abs(by).toFixed(4), total: +(kind === 'strip' ? Math.abs(bx) : Math.abs(bx) + Math.abs(by)).toFixed(4) };
}

// Style features for the per-category outlier test (no model, no download).
export function styleFeatures(img) {
  const { w, h, data } = img, n = w * h;
  const clear = new Uint8Array(n);
  for (let i = 0; i < n; i++) clear[i] = data[i * 4 + 3] < 128 ? 1 : 0;
  const { dist } = bfsDistance(clear, w, h, 6, true);
  const Ls = new Float32Array(n);
  let sL = 0, sC = 0, c = 0, rim = 0, rimN = 0, core = 0, coreN = 0;
  for (let i = 0; i < n; i++) {
    if (clear[i]) continue;
    const p = i * 4, [L, a, b] = oklab(data[p], data[p + 1], data[p + 2]);
    Ls[i] = L; sL += L; sC += Math.hypot(a, b); c++;
    if (dist[i] <= 2) { rim += L; rimN++; } else if (dist[i] > 5) { core += L; coreN++; }
  }
  let lap = 0, lapN = 0, lapS = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (dist[i] <= 3 || clear[i]) continue;
    const v = 4 * Ls[i] - Ls[i - 1] - Ls[i + 1] - Ls[i - w] - Ls[i + w];
    lap += v * v; lapS += v; lapN++;
  }
  const pb = partialBand(img);
  return {
    meanL: c ? +(sL / c).toFixed(4) : 0,
    meanC: c ? +(sC / c).toFixed(4) : 0,
    laplacianVar: lapN ? +((lap / lapN - (lapS / lapN) ** 2) * 1e4).toFixed(3) : 0,
    partialRatio: pb.ratio,
    outlineDarkness: rimN && coreN ? +(core / coreN - rim / rimN).toFixed(4) : 0,
  };
}

// Modified z-score (Iglewicz and Hoaglin) of each feature against the approved set.
export function outliers(features, approved, limit) {
  const out = [];
  for (const k of Object.keys(features)) {
    const vals = approved.map((f) => f[k]).filter((v) => Number.isFinite(v));
    if (vals.length < 3) continue;
    const med = median(vals);
    const mad = median(vals.map((v) => Math.abs(v - med)));
    if (mad === 0) continue;
    const z = (0.6745 * (features[k] - med)) / mad;
    if (Math.abs(z) > limit) out.push({ feature: k, value: features[k], median: +med.toFixed(4), z: +z.toFixed(2) });
  }
  return out;
}
