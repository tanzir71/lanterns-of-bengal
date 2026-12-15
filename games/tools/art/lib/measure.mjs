// Measurements on an extracted image: framing, ground contact (side view), centre of mass (top
// down), haze, key residue, edge halo, painted shadows, ground patches and a generator's corner mark.
import { alphaBounds, luma } from './raster.mjs';
import { oklab, hueDeg, hueDiff } from './oklab.mjs';
import { alphaMask, bfsDistance, label } from './grid.mjs';

export function framing(img) {
  const { w, h, data } = img;
  let borderPx = 0, maxBorderAlpha = 0;
  const at = (x, y) => data[(y * w + x) * 4 + 3];
  const visit = (x, y) => { const a = at(x, y); if (a > 0) { borderPx++; if (a > maxBorderAlpha) maxBorderAlpha = a; } };
  for (let x = 0; x < w; x++) { visit(x, 0); visit(x, h - 1); }
  for (let y = 1; y < h - 1; y++) { visit(0, y); visit(w - 1, y); }
  const b = alphaBounds(img, 1);
  const margin = b ? { left: b.x, top: b.y, right: w - b.x - b.w, bottom: h - b.y - b.h } : null;
  const minMargin = margin ? Math.min(margin.left, margin.top, margin.right, margin.bottom) : 0;
  return { borderPx, maxBorderAlpha, bounds: b, margin, minMarginFrac: margin ? +(minMargin / Math.min(w, h)).toFixed(4) : 0 };
}

// Side view: lowest opaque row, the columns that touch it (the foot or wheel contact span), and the
// tilt of the supporting edge under the centre of mass (lower convex hull of the bottom profile).
export function groundContact(img, cfg) {
  const { w, h, data } = img;
  const prof = new Int32Array(w).fill(-1);
  let top = h, sx = 0, sa = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a >= 128) { prof[x] = y; if (y < top) top = y; }
      sx += x * a; sa += a;
    }
  }
  let baseline = -1;
  for (let x = 0; x < w; x++) if (prof[x] > baseline) baseline = prof[x];
  if (baseline < 0) return null;
  const objH = baseline - top + 1;
  const tol = Math.max(cfg.contactTolMinPx, Math.round(objH * cfg.contactTolFrac));
  let c0 = -1, c1 = -1, groups = 0, last = -10;
  for (let x = 0; x < w; x++) {
    if (prof[x] >= 0 && prof[x] >= baseline - tol) {
      if (c0 < 0) c0 = x;
      c1 = x;
      if (x - last > cfg.contactGroupGapPx) groups++;
      last = x;
    }
  }
  // Lower hull in y-up coordinates (Y = -y), monotone chain.
  const pts = [];
  for (let x = 0; x < w; x++) if (prof[x] >= 0) pts.push([x, -prof[x] - 1]);
  const hull = [];
  for (const p of pts) {
    while (hull.length >= 2) {
      const a = hull[hull.length - 2], b = hull[hull.length - 1];
      if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 0) hull.pop(); else break;
    }
    hull.push(p);
  }
  const comX = sa ? sx / sa : w / 2;
  let tilt = 0, supportLen = 0;
  for (let i = 0; i + 1 < hull.length; i++) {
    if (hull[i][0] <= comX && hull[i + 1][0] >= comX) {
      const dx = hull[i + 1][0] - hull[i][0], dy = hull[i + 1][1] - hull[i][1];
      tilt = (Math.atan2(dy, dx) * 180) / Math.PI;
      supportLen = dx;
      break;
    }
  }
  const b = alphaBounds(img, 1);
  return {
    baseline, contactSpan: [c0, c1], contactGroups: groups, contactTolPx: tol,
    tiltDeg: +tilt.toFixed(2), supportLenFrac: b ? +(supportLen / b.w).toFixed(3) : 0,
    pivot: { x: (c0 + c1 + 1) / 2, y: baseline + 1 },
  };
}

// Top down: alpha-weighted centre of mass against the centre of the alpha bounds.
export function centreOfMass(img) {
  const { w, h, data } = img;
  let sx = 0, sy = 0, sa = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = data[(y * w + x) * 4 + 3]; sx += (x + 0.5) * a; sy += (y + 0.5) * a; sa += a; }
  const b = alphaBounds(img, 1);
  if (!b || !sa) return null;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  return {
    com: { x: +(sx / sa).toFixed(2), y: +(sy / sa).toFixed(2) }, boundsCentre: { x: cx, y: cy },
    offsetFrac: { x: +((sx / sa - cx) / b.w).toFixed(4), y: +((sy / sa - cy) / b.h).toFixed(4) },
    frameOffsetFrac: { x: +((cx - w / 2) / w).toFixed(4), y: +((cy - h / 2) / h).toFixed(4) },
    pivot: { x: cx, y: cy },
  };
}

// Semi-transparent pixels far from the solid body (painted glow, mist, a matte that never reached 0)
// and translucency inside the body.
export function haze(img, cfg) {
  const { w, h, data } = img;
  const n = w * h, body = alphaMask(img, cfg.hazeBodyAlpha);
  const distPx = Math.max(cfg.hazeDistMinPx, Math.round(Math.max(w, h) * cfg.hazeDistFrac));
  const { dist } = bfsDistance(body, w, h, distPx + 1, true);
  const clear = new Uint8Array(n);
  for (let i = 0; i < n; i++) clear[i] = data[i * 4 + 3] === 0 ? 1 : 0;
  const dClear = bfsDistance(clear, w, h, cfg.interiorDepthPx + 1, true).dist;
  let bodyArea = 0, hazePx = 0, interior = 0, translucent = 0;
  for (let i = 0; i < n; i++) {
    const a = data[i * 4 + 3];
    if (body[i]) bodyArea++;
    if (a > 0 && !body[i] && dist[i] > distPx) hazePx++;
    if (dClear[i] > cfg.interiorDepthPx) { interior++; if (a < cfg.translucentBelow) translucent++; }
  }
  return {
    hazePx, hazeDistPx: distPx, hazeFraction: bodyArea ? +(hazePx / bodyArea).toFixed(5) : 0,
    translucentInteriorFraction: interior ? +(translucent / interior).toFixed(5) : 0,
  };
}

// Edge pixels whose colour is still close to a key colour, and the halo: rim luminance minus the
// luminance a few pixels inside (positive = a light rim, typically a matte from a white backdrop).
export function edgeQuality(img, keys, cfg) {
  const { w, h, data } = img;
  const n = w * h, clear = new Uint8Array(n);
  for (let i = 0; i < n; i++) clear[i] = data[i * 4 + 3] === 0 ? 1 : 0;
  const { dist } = bfsDistance(clear, w, h, 4, false);
  let edge = 0, residue = 0, rimL = 0, rimW = 0, inL = 0, inN = 0;
  const r2 = cfg.residueDist * cfg.residueDist;
  for (let i = 0; i < n; i++) {
    const p = i * 4, a = data[p + 3];
    if (!a) continue;
    const d = dist[i];
    if (d <= cfg.residueZonePx) {
      edge++;
      for (const K of keys) {
        const dr = data[p] - K[0], dg = data[p + 1] - K[1], db = data[p + 2] - K[2];
        if (dr * dr + dg * dg + db * db < r2) { residue++; break; }
      }
    }
    const L = luma(data[p], data[p + 1], data[p + 2]);
    if (d === 1) { rimL += L * a; rimW += a; } else if (d === 3 && a === 255) { inL += L; inN++; }
  }
  return {
    edgePx: edge, residuePx: residue, residueFraction: edge ? +(residue / edge).toFixed(5) : 0,
    haloLuma: rimW && inN ? +(rimL / rimW - inL / inN).toFixed(2) : 0,
  };
}

// Painted cast shadow. On a chroma master: object pixels whose original colour sits on the line from
// black to the key (the key darkened). On native alpha: dark, translucent pixels.
export function paintedShadow(original, extracted, key, cfg) {
  const { w, h } = extracted;
  const o = original.data, e = extracted.data;
  let obj = 0, shadow = 0;
  // Native alpha: only translucent dark pixels away from the solid body count (an outline's own
  // anti-aliased edge is dark and translucent too, but hugs the body).
  let dBody = null;
  if (!key) {
    const body = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) body[i] = e[i * 4 + 3] >= 250 ? 1 : 0;
    dBody = bfsDistance(body, w, h, cfg.shadowAwayPx + 1, true).dist;
  }
  const kk = key ? key[0] * key[0] + key[1] * key[1] + key[2] * key[2] : 0;
  for (let i = 0; i < w * h; i++) {
    const p = i * 4, a = e[p + 3];
    if (!a) continue;
    obj++;
    if (key && kk > 0) {
      // Solid interior only: anti-aliased outline-on-key edge pixels also sit on the black-to-key line.
      const x = i % w;
      if (a !== 255 || x === 0 || x === w - 1 || i < w || i >= w * (h - 1) || e[p - 1] !== 255 || e[p + 7] !== 255 || e[p - w * 4 + 3] !== 255 || e[p + w * 4 + 3] !== 255) continue;
      const t = (o[p] * key[0] + o[p + 1] * key[1] + o[p + 2] * key[2]) / kk;
      if (t < cfg.shadowTMin || t > cfg.shadowTMax) continue;
      const dr = o[p] - t * key[0], dg = o[p + 1] - t * key[1], db = o[p + 2] - t * key[2];
      if (dr * dr + dg * dg + db * db < cfg.shadowLineDist * cfg.shadowLineDist) shadow++;
    } else if (a >= cfg.shadowAlphaMin && a <= cfg.shadowAlphaMax && dBody[i] > cfg.shadowAwayPx && luma(e[p], e[p + 1], e[p + 2]) <= cfg.shadowLumaMax) {
      shadow++;
    }
  }
  return { shadowPx: shadow, shadowFraction: obj ? +(shadow / obj).toFixed(5) : 0, method: key ? 'darkened key' : 'dark translucent' };
}

// A painted ground patch under a side-view object: a flat, solid bottom band that sticks out past
// the object just above it.
export function groundPatch(img, cfg) {
  const b = alphaBounds(img, 128);
  if (!b) return { overhangFrac: 0, bottomFill: 0 };
  const { w, data } = img;
  const band = Math.max(2, Math.round(b.h * cfg.groundBandFrac));
  const widthOf = (y0, y1) => {
    let x0 = Infinity, x1 = -1;
    for (let y = y0; y <= y1; y++) for (let x = b.x; x < b.x + b.w; x++) if (data[(y * w + x) * 4 + 3] >= 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
    return x1 < 0 ? 0 : x1 - x0 + 1;
  };
  const yb = b.y + b.h - 1;
  const bottomW = widthOf(yb - band + 1, yb);
  // Compare with the object between 10% and 30% of its height above the bottom.
  const aboveW = widthOf(Math.max(b.y, yb - Math.round(b.h * 0.3)), yb - Math.round(b.h * 0.1));
  // Solid share of the bottom band within its own extent: a painted ground disc is solid across
  // its width; two wheels or two feet leave a gap.
  let filled = 0, x0 = Infinity, x1 = -1;
  for (let x = b.x; x < b.x + b.w; x++) {
    let any = false;
    for (let y = yb - band + 1; y <= yb && !any; y++) any = data[(y * w + x) * 4 + 3] >= 128;
    if (any) { filled++; if (x < x0) x0 = x; x1 = x; }
  }
  // Colour of the band against the object above it (consistency research): a painted shadow is
  // dark, a painted ground differs in hue; a flared trunk or a plinth is the object's own colour.
  const mean = (y0, y1) => {
    let L = 0, A = 0, B = 0, n = 0;
    for (let y = y0; y <= y1; y++) for (let x = b.x; x < b.x + b.w; x++) { const p = (y * w + x) * 4; if (data[p + 3] < 128) continue; const o = oklab(data[p], data[p + 1], data[p + 2]); L += o[0]; A += o[1]; B += o[2]; n++; }
    return n ? [L / n, A / n, B / n] : [0, 0, 0];
  };
  const bc = mean(yb - band + 1, yb), ac = mean(Math.max(b.y, yb - Math.round(b.h * 0.3)), yb - Math.round(b.h * 0.1));
  return {
    overhangFrac: aboveW ? +((bottomW - aboveW) / aboveW).toFixed(4) : 0, bottomFill: x1 >= 0 ? +(filled / (x1 - x0 + 1)).toFixed(4) : 0,
    bandL: +bc[0].toFixed(3), bandChroma: +Math.hypot(bc[1], bc[2]).toFixed(3), hueDiffDeg: +hueDiff(hueDeg(bc[1], bc[2]), hueDeg(ac[1], ac[2])).toFixed(1),
  };
}

// A generator's mark: a small, bright, low-saturation four-point star in a corner. Works on keyed
// images (candidates must be visible) and on opaque sheets (candidates must stand out from the
// corner's own median brightness).
export function cornerMark(img, cfg) {
  const { w, h, data } = img;
  const s = Math.max(8, Math.round(Math.min(w, h) * cfg.markCornerFrac));
  const found = [];
  for (const [cx, cy, name] of [[0, 0, 'top-left'], [w - s, 0, 'top-right'], [0, h - s, 'bottom-left'], [w - s, h - s, 'bottom-right']]) {
    const lum = new Float32Array(s * s), alpha = new Uint8Array(s * s), sat = new Uint8Array(s * s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const p = ((cy + y) * w + cx + x) * 4;
      lum[y * s + x] = luma(data[p], data[p + 1], data[p + 2]);
      alpha[y * s + x] = data[p + 3];
      sat[y * s + x] = Math.max(data[p], data[p + 1], data[p + 2]) - Math.min(data[p], data[p + 1], data[p + 2]);
    }
    const sorted = Float32Array.from(lum).sort();
    const opaqueCorner = alpha.every((a) => a === 255);
    const base = opaqueCorner ? sorted[sorted.length >> 1] : 0;
    const cand = new Uint8Array(s * s);
    for (let i = 0; i < s * s; i++) {
      const visible = opaqueCorner ? lum[i] >= base + cfg.markMinContrast : alpha[i] >= 64 && lum[i] >= cfg.markMinLuma;
      cand[i] = visible && sat[i] <= cfg.markMaxSaturation ? 1 : 0;
    }
    const { count, stats, labels } = label(cand, s, s, true);
    for (let l = 1; l <= count; l++) {
      const st = stats[l], bb = st.bbox;
      if (st.area < cfg.markMinArea || bb.w < 5 || bb.h < 5) continue;
      const aspect = bb.w / bb.h, fill = st.area / (bb.w * bb.h);
      if (aspect < 0.6 || aspect > 1.67 || fill < cfg.markFillMin || fill > cfg.markFillMax) continue;
      // Arms on the axes through the centre, not on the diagonals.
      const mx = Math.round(st.cx), my = Math.round(st.cy), r = Math.floor(Math.min(bb.w, bb.h) / 2);
      let axis = 0, diag = 0;
      for (let k = Math.ceil(r * 0.4); k <= r; k++) {
        for (const [dx, dy] of [[k, 0], [-k, 0], [0, k], [0, -k]]) { const x = mx + dx, y = my + dy; if (x >= 0 && y >= 0 && x < s && y < s && labels[y * s + x] === l) axis++; }
        const kd = Math.round(k * 0.7071);
        for (const [dx, dy] of [[kd, kd], [-kd, kd], [kd, -kd], [-kd, -kd]]) { const x = mx + dx, y = my + dy; if (x >= 0 && y >= 0 && x < s && y < s && labels[y * s + x] === l) diag++; }
      }
      const starness = axis / Math.max(1, diag);
      if (starness >= cfg.markStarness) found.push({ corner: name, x: cx + bb.x, y: cy + bb.y, w: bb.w, h: bb.h, fill: +fill.toFixed(2), starness: +starness.toFixed(2) });
    }
  }
  return { marks: found, cornerPx: s };
}
