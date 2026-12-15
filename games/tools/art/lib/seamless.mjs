// Seamless tiles and strips: roll by half, repair the join (minimum-error cut or cross-fade with
// the unrolled image, whose middle is continuous), roll back. Verified by tiling and measuring.
import { blit, create } from './raster.mjs';
import { lightingDrift } from './quality.mjs';

function roll(img, dx, dy) {
  const { w, h, data } = img, out = create(w, h);
  for (let y = 0; y < h; y++) {
    const sy = (y - dy + h * 4) % h;
    for (let x = 0; x < w; x++) {
      const sx = (x - dx + w * 4) % w;
      const s = (sy * w + sx) * 4, d = (y * w + x) * 4;
      out.data[d] = data[s]; out.data[d + 1] = data[s + 1]; out.data[d + 2] = data[s + 2]; out.data[d + 3] = data[s + 3];
    }
  }
  return out;
}

function transpose(img) {
  const out = create(img.h, img.w);
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const s = (y * img.w + x) * 4, d = (x * img.h + y) * 4;
    for (let c = 0; c < 4; c++) out.data[d + c] = img.data[s + c];
  }
  return out;
}

// Cross-fade in premultiplied space so alpha strips blend correctly.
export function repairHorizontal(img, cfg) {
  const { w, h } = img;
  const half = w >> 1;
  const rolled = roll(img, half, 0);
  const band = Math.min(half - 1, Math.max(cfg.minBandPx, Math.round(w * cfg.bandFrac)));
  const out = rolled;
  for (let x = half - band; x < half + band; x++) {
    const t = 1 - Math.abs((x + 0.5 - half) / band); // 1 at the join, 0 at the band edges
    const wt = t * t * (3 - 2 * t);
    for (let y = 0; y < h; y++) {
      const p = (y * w + x) * 4;
      const ar = rolled.data[p + 3] / 255, ao = img.data[p + 3] / 255;
      const a = ar * (1 - wt) + ao * wt;
      for (let c = 0; c < 3; c++) {
        const v = rolled.data[p + c] * ar * (1 - wt) + img.data[p + c] * ao * wt;
        out.data[p + c] = a > 0 ? Math.max(0, Math.min(255, Math.round(v / a))) : Math.round(rolled.data[p + c] * (1 - wt) + img.data[p + c] * wt);
      }
      out.data[p + 3] = Math.round(a * 255);
    }
  }
  return { img: roll(out, w - half, 0), bandPx: band };
}

// Minimum-error boundary cut (Efros and Freeman): in each half of the band a dynamic-programming
// path from top to bottom through the squared difference of the rolled and unrolled images; the
// rolled image is kept outside the paths, the unrolled (continuous) one between them. Less
// ghosting than a cross-fade on structured ground (brick, planks).
export function cutHorizontal(img, cfg) {
  const { w, h } = img;
  const half = w >> 1;
  const rolled = roll(img, half, 0);
  const band = Math.min(half - 1, Math.max(cfg.minBandPx, Math.round(w * cfg.bandFrac)));
  const pm = (im, p, c) => im.data[p + c] * im.data[p + 3] / 255;
  const err = (x, y) => { const p = (y * w + x) * 4; let e = 0; for (let c = 0; c < 3; c++) e += (pm(rolled, p, c) - pm(img, p, c)) ** 2; return e + (rolled.data[p + 3] - img.data[p + 3]) ** 2; };
  const path = (x0, x1) => {
    const n = x1 - x0, E = new Float64Array(n * h), from = new Int8Array(n * h);
    for (let y = 0; y < h; y++) for (let i = 0; i < n; i++) {
      let best = 0, bf = 0;
      if (y > 0) { best = Infinity; for (const d of [0, -1, 1]) { const j = i + d; if (j < 0 || j >= n) continue; const v = E[(y - 1) * n + j]; if (v < best) { best = v; bf = d; } } }
      E[y * n + i] = err(x0 + i, y) + best; from[y * n + i] = bf;
    }
    const cut = new Int32Array(h);
    let bi = 0;
    for (let i = 1; i < n; i++) if (E[(h - 1) * n + i] < E[(h - 1) * n + bi]) bi = i;
    for (let y = h - 1; y >= 0; y--) { cut[y] = x0 + bi; bi += from[y * n + bi]; }
    return cut;
  };
  const left = path(half - band, half), right = path(half, half + band);
  const out = { w, h, data: new Uint8Array(rolled.data) };
  for (let y = 0; y < h; y++) for (let x = left[y]; x < right[y]; x++) { const p = (y * w + x) * 4; for (let c = 0; c < 4; c++) out.data[p + c] = img.data[p + c]; }
  return { img: roll(out, w - half, 0), bandPx: band };
}

// Both repairs are tried and the one with the lower measured seam ratio is kept (reported).
// A repair must not add a lighting ramp: a hard cut can move a bright or dark patch to the edges
// (measured: drift 0.007 -> 0.036 on a test strip). Repairs that keep drift within the limit (or no
// worse than delivered) are preferred; among those the lower seam ratio wins.
export function makeSeamless(img, kind, cfg) {
  const before = seamError(img, kind), driftBefore = lightingDrift(img, kind).total;
  const bandPx = Math.max(cfg.minBandPx, Math.round(img.w * cfg.bandFrac));
  // Already seamless: leave it alone (a cross-fade ghosts structured detail for nothing).
  if (before.worst <= (cfg.seamWarn ?? 0)) return { img, report: { before, after: before, method: 'none (already seamless)', driftBefore, tried: [], bandPx } };
  const run = (fn, method) => {
    let cur = fn(img, cfg).img;
    if (kind === 'tile') cur = transpose(fn(transpose(cur), cfg).img);
    const after = seamError(cur, kind), drift = lightingDrift(cur, kind).total;
    return { img: cur, after, drift, method, ok: drift <= Math.max(cfg.driftLimit ?? Infinity, driftBefore) };
  };
  const tried = [run(cutHorizontal, 'min-error cut'), run(repairHorizontal, 'cross-fade')];
  const best = [...tried].sort((a, b) => (b.ok - a.ok) || (a.after.worst - b.after.worst))[0];
  return { img: best.img, report: { before, after: best.after, method: best.method, driftBefore, tried: tried.map((t) => ({ method: t.method, seam: t.after.worst, drift: t.drift })), bandPx } };
}

// Tile the image (2x across, and 2x down for tiles), then compare the colour step across each join
// with the median step across every other column (or row) boundary of the tiled image.
export function seamError(img, kind) {
  const { w, h } = img;
  const ny = kind === 'tile' ? 2 : 1;
  const t = create(w * 2, h * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < 2; i++) blit(t, img, i * w, j * h);
  const res = { x: boundaryRatio(t, w - 1, true) };
  if (kind === 'tile') res.y = boundaryRatio(t, h - 1, false);
  res.worst = Math.max(res.x.ratio, res.y ? res.y.ratio : 0);
  return res;
}

function boundaryRatio(t, joinAt, vertical) {
  const { w, h, data } = t;
  const lines = vertical ? w - 1 : h - 1, len = vertical ? h : w;
  const steps = new Float64Array(lines);
  for (let k = 0; k < lines; k++) {
    let s = 0;
    for (let m = 0; m < len; m++) {
      const p = vertical ? (m * w + k) * 4 : (k * w + m) * 4;
      const q = vertical ? p + 4 : p + w * 4;
      const ap = data[p + 3] / 255, aq = data[q + 3] / 255;
      for (let c = 0; c < 3; c++) s += Math.abs(data[p + c] * ap - data[q + c] * aq);
      s += Math.abs(data[p + 3] - data[q + 3]);
    }
    steps[k] = s / len;
  }
  const sorted = Float64Array.from(steps).sort();
  const typical = Math.max(0.5, sorted[sorted.length >> 1]);
  return { join: +steps[joinAt].toFixed(2), typical: +typical.toFixed(2), ratio: +(steps[joinAt] / typical).toFixed(3) };
}
