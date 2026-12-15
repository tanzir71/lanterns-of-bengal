// Synthetic test images drawn in code: a tiny supersampled rasteriser (discs, rings, polygons,
// thick lines) and a few stand-in subjects (a side-view rickshaw, a top-down cart, strips).
// Deterministic: a fixed-seed generator supplies the backdrop noise.

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const disc = (cx, cy, r, col) => ({ col, bb: [cx - r, cy - r, cx + r, cy + r], hit: (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r });
export const ring = (cx, cy, r0, r1, col) => ({ col, bb: [cx - r1, cy - r1, cx + r1, cy + r1], hit: (x, y) => { const d = (x - cx) ** 2 + (y - cy) ** 2; return d >= r0 * r0 && d <= r1 * r1; } });
export const rect = (x0, y0, w, h, col) => ({ col, bb: [x0, y0, x0 + w, y0 + h], hit: (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h });
export const ellipse = (cx, cy, rx, ry, col) => ({ col, bb: [cx - rx, cy - ry, cx + rx, cy + ry], hit: (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 });
export function line(x0, y0, x1, y1, wd, col) {
  const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy, r = wd / 2;
  return { col, bb: [Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r], hit: (x, y) => { const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L2)); return (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2 <= r * r; } };
}
export function poly(pts, col) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { col, bb: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], hit: (x, y) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  } };
}
// Four-point star (a generator's sparkle mark).
export function star(cx, cy, r, col) {
  const pts = [];
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 - Math.PI / 2, rr = k % 2 ? r * 0.22 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return poly(pts, col);
}

// Render shapes (later on top) over a background function, 4x4 supersampled, premultiplied average.
// Shape colours may carry alpha (4th value, 0..1): they blend over what is below.
export function render(w, h, bg, shapes, ss = 4) {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const near = shapes.filter((s) => x + 1 >= s.bb[0] && x <= s.bb[2] && y + 1 >= s.bb[1] && y <= s.bb[3]);
      let r = 0, g = 0, b = 0, a = 0;
      const base = bg(x, y);
      for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) {
        const sx = x + (i + 0.5) / ss, sy = y + (j + 0.5) / ss;
        let cr = base[0], cg = base[1], cb = base[2], ca = base[3] / 255;
        cr *= ca; cg *= ca; cb *= ca;
        for (const s of near) {
          if (!s.hit(sx, sy)) continue;
          const sa = s.col[3] === undefined ? 1 : s.col[3];
          cr = s.col[0] * sa + cr * (1 - sa); cg = s.col[1] * sa + cg * (1 - sa); cb = s.col[2] * sa + cb * (1 - sa); ca = sa + ca * (1 - sa);
        }
        r += cr; g += cg; b += cb; a += ca;
      }
      const p = (y * w + x) * 4, n = ss * ss;
      data[p + 3] = Math.round((a / n) * 255);
      if (a > 0) { data[p] = Math.round(r / a); data[p + 1] = Math.round(g / a); data[p + 2] = Math.round(b / a); }
    }
  }
  return { w, h, data };
}

export const OUTLINE = [52, 36, 28], BODY = [196, 92, 54], HOOD = [46, 70, 104], SEAT = [140, 120, 84], HUB = [120, 110, 96];
export const MAGENTA = [255, 0, 255, 255];
export const flatBg = (c, noise = 0, seed = 7) => { const R = rng(seed); return () => { const n = noise ? Math.round((R() - 0.5) * 2 * noise) : 0; return [Math.max(0, Math.min(255, c[0] + n)), Math.max(0, Math.min(255, c[1] + n)), Math.max(0, Math.min(255, c[2] + n)), c[3]]; }; };
export const clearBg = () => [0, 0, 0, 0];

// A wheel: tyre ring, eight spokes, hub. The gaps between spokes are enclosed background.
export function wheel(cx, cy, r, lines = 6) {
  const s = [ring(cx, cy, r * 0.8, r, OUTLINE)];
  for (let k = 0; k < lines; k++) { const a = (k * Math.PI) / lines; s.push(line(cx - Math.cos(a) * r * 0.82, cy - Math.sin(a) * r * 0.82, cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82, Math.max(2, r * 0.06), OUTLINE)); }
  s.push(disc(cx, cy, r * 0.2, OUTLINE), disc(cx, cy, r * 0.14, HUB));
  return s;
}

// Side-view stand-in for a cycle rickshaw, about 0.8 of the frame wide, wheels on one ground line.
// window: an outlined opening that shows the backdrop. nearKey: interior paint close to the key.
export function rickshaw(w, h, o = {}) {
  const gy = o.groundY ?? h * 0.86, r = h * 0.16, x0 = o.x0 ?? w * 0.12, len = o.len ?? w * 0.76;
  const lift = o.liftRear ?? 0;
  const s = [];
  const bodyTop = gy - r * 3.1;
  s.push(poly([[x0 + len * 0.1, gy - r * 1.2], [x0 + len * 0.95, gy - r * 1.2], [x0 + len * 0.98, bodyTop + r * 0.6], [x0 + len * 0.55, bodyTop], [x0 + len * 0.12, bodyTop + r * 0.4]], OUTLINE));
  s.push(poly([[x0 + len * 0.12 + 4, gy - r * 1.2 - 4], [x0 + len * 0.95 - 4, gy - r * 1.2 - 4], [x0 + len * 0.98 - 5, bodyTop + r * 0.6 + 4], [x0 + len * 0.55, bodyTop + 4], [x0 + len * 0.12 + 5, bodyTop + r * 0.4 + 4]], BODY));
  s.push(poly([[x0 + len * 0.5, bodyTop + 2], [x0 + len * 0.92, bodyTop + r * 0.55], [x0 + len * 0.9, bodyTop - r * 0.9], [x0 + len * 0.6, bodyTop - r * 1.2]], HOOD));
  if (o.window !== false) {
    const wx = x0 + len * 0.62, wy = bodyTop + r * 0.85, ww = len * 0.18, wh = r * 0.8;
    s.push(rect(wx - 4, wy - 4, ww + 8, wh + 8, OUTLINE), rect(wx, wy, ww, wh, o.windowColour || [255, 0, 255]));
  }
  if (o.nearKey) s.push(rect(x0 + len * 0.22, bodyTop + r * 0.9, len * 0.14, r * 0.7, OUTLINE), rect(x0 + len * 0.22 + 4, bodyTop + r * 0.9 + 4, len * 0.14 - 8, r * 0.7 - 8, o.nearKey), rect(x0 + len * 0.40, bodyTop + r * 0.9, len * 0.12, r * 0.7, OUTLINE), rect(x0 + len * 0.40 + 4, bodyTop + r * 0.9 + 4, len * 0.12 - 8, r * 0.7 - 8, o.nearKey2 || o.nearKey));
  s.push(rect(x0 + len * 0.3, gy - r * 1.25, len * 0.08, r * 0.2, SEAT));
  s.push(...wheel(x0 + r * 1.05, gy - r - lift, r), ...wheel(x0 + len - r * 1.05, gy - r, r));
  return s;
}

// Top-down stand-in: a cart seen from above, nose up.
export function cartTop(w, h, o = {}) {
  const cx = o.cx ?? w / 2, cy = h / 2, L = h * 0.7, W = L * 0.42;
  const s = [rect(cx - W / 2 - 4, cy - L / 2 - 4, W + 8, L + 8, OUTLINE), rect(cx - W / 2, cy - L / 2, W, L, BODY), rect(cx - W / 2 + 6, cy - L * 0.1, W - 12, L * 0.45, HOOD)];
  if (o.stick) s.push(line(cx + W / 2, cy, cx + W / 2 + L * 0.9, cy, 10, OUTLINE));
  return s;
}

// A strip of texture: stripes and blobs. seamless=true uses whole periods so the ends meet.
// band: only the middle band rows are texture, the rest is the key (a strip as generated).
export function strip(w, h, seamless, seed = 3, ramp = 0, band = null) {
  const R = rng(seed), data = new Uint8Array(w * h * 4);
  const periods = seamless ? [3, 7, 13] : [3.37, 7.61, 12.9];
  const ph = periods.map(() => R() * Math.PI * 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0;
    periods.forEach((k, i) => { v += Math.sin((x / w) * k * 2 * Math.PI + ph[i] + y * 0.05 * i) / (i + 1); });
    const rampV = (x / w) * ramp;
    const p = (y * w + x) * 4;
    data[p] = Math.max(0, Math.min(255, Math.round(120 + v * 30 + rampV)));
    data[p + 1] = Math.max(0, Math.min(255, Math.round(100 + v * 24 + rampV * 0.6)));
    data[p + 2] = Math.max(0, Math.min(255, Math.round(70 + v * 14)));
    data[p + 3] = 255;
    if (band && (y < band[0] * h || y >= band[1] * h)) { data[p] = 255; data[p + 1] = 0; data[p + 2] = 255; }
  }
  return { w, h, data };
}
