// Background plate for the chroma route: generated "flat" backdrops drift by 10 to 20 levels and
// vignette (edges research, E5: a real backdrop measured 223,12,217, not #FF00FF), so the key is a
// per-pixel plate estimated from the image, never a nominal colour.
//   difference mode (saturated keys: magenta, green, blue): signal s(C) = min(key channels) -
//     max(other channels); candidates have s >= 0.85 s_border and s / max(R,G,B) >= 0.8.
//   distance mode (low-chroma backdrops such as the prototype's dark sheets): candidates lie within
//     a noise-scaled distance of the border median.
// A 32 px grid of per-channel medians over candidates, holes filled by neighbour averaging,
// upsampled bilinearly. QA: plate range, candidate noise, and how key-like the border is.
import { percentile } from './grid.mjs';

export function keyRule(K) {
  const mean = (K[0] + K[1] + K[2]) / 3;
  const hi = [0, 1, 2].filter((c) => K[c] > mean), lo = [0, 1, 2].filter((c) => K[c] <= mean);
  return { hi, lo, s: (r, g, b) => { const v = [r, g, b]; return Math.min(...hi.map((c) => v[c])) - Math.max(...lo.map((c) => v[c])); } };
}

function median3(list, data) {
  const out = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const h = new Uint32Array(256);
    for (const p of list) h[data[p + c]]++;
    let acc = 0;
    for (let v = 0; v < 256; v++) { acc += h[v]; if (acc * 2 >= list.length) { out[c] = v; break; } }
  }
  return out;
}

// rowsOnly: strips run off the left and right edges by design; only the top and bottom border
// bands are backdrop.
export function estimatePlate(img, cfg, rowsOnly = false) {
  const { w, h, data } = img, n = w * h;
  const band = Math.max(3, Math.round(Math.min(w, h) * cfg.borderBandFrac));
  const border = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (y >= band && y < h - band && (rowsOnly || (x >= band && x < w - band))) { if (!rowsOnly) x = w - band - 1; else x = w; continue; }
    border.push((y * w + x) * 4);
  }
  const K0 = median3(border, data);
  const chroma = Math.max(...K0) - Math.min(...K0);
  const mode = chroma >= cfg.differenceMinKeyChroma ? 'difference' : 'distance';
  const rule = keyRule(K0);
  const cand = new Uint8Array(n);
  let sB = 0, tDist = 0;
  if (mode === 'difference') {
    sB = percentile(border.map((p) => rule.s(data[p], data[p + 1], data[p + 2])), 50);
    for (let i = 0; i < n; i++) {
      const p = i * 4, s = rule.s(data[p], data[p + 1], data[p + 2]), mx = Math.max(data[p], data[p + 1], data[p + 2]);
      cand[i] = s >= cfg.candidateSignalFrac * sB && mx > 0 && s / mx >= cfg.candidateRatio ? 1 : 0;
    }
  } else {
    const d = border.map((p) => Math.hypot(data[p] - K0[0], data[p + 1] - K0[1], data[p + 2] - K0[2]));
    tDist = Math.max(cfg.distanceMin, percentile(d, 90) * cfg.distanceNoiseMul);
    for (let i = 0; i < n; i++) {
      const p = i * 4;
      cand[i] = Math.hypot(data[p] - K0[0], data[p + 1] - K0[1], data[p + 2] - K0[2]) <= tDist ? 1 : 0;
    }
  }
  const borderKeyLike = border.filter((p) => cand[p >> 2]).length / border.length;
  // Grid of medians.
  const G = cfg.plateCellPx, gw = Math.ceil(w / G), gh = Math.ceil(h / G);
  const cell = new Float32Array(gw * gh * 3), have = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const list = [];
    let total = 0;
    for (let y = gy * G; y < Math.min(h, (gy + 1) * G); y++) for (let x = gx * G; x < Math.min(w, (gx + 1) * G); x++) { total++; if (cand[y * w + x]) list.push((y * w + x) * 4); }
    if (list.length >= total * cfg.plateCellMinFrac) { const m = median3(list, data); cell.set(m, (gy * gw + gx) * 3); have[gy * gw + gx] = 1; }
  }
  if (!have.some((v) => v)) { cell.fill(0); for (let k = 0; k < gw * gh; k++) { cell.set(K0, k * 3); have[k] = 1; } }
  for (let pass = 0; pass < gw + gh && have.some((v) => !v); pass++) {
    const next = Uint8Array.from(have);
    for (let k = 0; k < gw * gh; k++) {
      if (have[k]) continue;
      const gx = k % gw, gy = (k - gx) / gw, s = [0, 0, 0];
      let m = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = gx + dx, y = gy + dy;
        if (x < 0 || y < 0 || x >= gw || y >= gh || !have[y * gw + x]) continue;
        for (let c = 0; c < 3; c++) s[c] += cell[(y * gw + x) * 3 + c];
        m++;
      }
      if (m) { for (let c = 0; c < 3; c++) cell[k * 3 + c] = s[c] / m; next[k] = 1; }
    }
    have.set(next);
  }
  // Bilinear upsample from cell centres.
  const plate = new Float32Array(n * 3);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(gh - 1, Math.max(0, (y + 0.5) / G - 0.5)), y0 = Math.floor(fy), y1 = Math.min(gh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(gw - 1, Math.max(0, (x + 0.5) / G - 0.5)), x0 = Math.floor(fx), x1 = Math.min(gw - 1, x0 + 1), tx = fx - x0;
      for (let c = 0; c < 3; c++) {
        const a = cell[(y0 * gw + x0) * 3 + c], b = cell[(y0 * gw + x1) * 3 + c], cc = cell[(y1 * gw + x0) * 3 + c], d = cell[(y1 * gw + x1) * 3 + c];
        plate[(y * w + x) * 3 + c] = (a * (1 - tx) + b * tx) * (1 - ty) + (cc * (1 - tx) + d * tx) * ty;
      }
    }
  }
  // QA numbers.
  let lo = [255, 255, 255], hi = [0, 0, 0];
  for (let k = 0; k < gw * gh; k++) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], cell[k * 3 + c]); hi[c] = Math.max(hi[c], cell[k * 3 + c]); }
  let se = 0, sn = 0;
  for (let i = 0; i < n; i += 7) if (cand[i]) { for (let c = 0; c < 3; c++) se += (data[i * 4 + c] - plate[i * 3 + c]) ** 2; sn += 3; }
  const range = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  // Distance mode: once the plate follows the drift, background is only what sits within a few
  // noise widths of it. The coarse threshold above (needed to find the plate) eats dark paint on
  // dark backdrops (measured: the prototype's boat hull).
  if (mode === 'distance' && sn) tDist = Math.max(cfg.distanceFloor, Math.min(tDist, Math.sqrt(se / sn) * cfg.distanceNoiseRmsMul));
  return {
    plate, mode, rule, key: K0, sBorder: sB, distanceThreshold: +tDist.toFixed(2), band,
    plateRange: +range.toFixed(1), noiseRms: sn ? +Math.sqrt(se / sn).toFixed(2) : 0, borderKeyLike: +borderKeyLike.toFixed(4),
    offNominal: mode === 'difference' ? +Math.max(Math.abs(K0[0] - (K0[0] > 127 ? 255 : 0)), Math.abs(K0[1] - (K0[1] > 127 ? 255 : 0)), Math.abs(K0[2] - (K0[2] > 127 ? 255 : 0))).toFixed(0) : null,
    flat: range <= cfg.plateMaxRange && borderKeyLike >= cfg.borderKeyLikeMin,
  };
}
