// Grid algorithms on w*h masks: breadth-first distance with nearest-source tracking,
// flood fill and connected-component labelling. Single passes over typed arrays.

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// Chessboard (8-connected) or city-block (4-connected) distance from every seed pixel, up to maxDist.
// Returns dist (Uint16, 65535 = beyond maxDist) and src (index of the nearest seed, -1 if none).
// Ties go to the seed reached first in scan order, so results are deterministic.
export function bfsDistance(seed, w, h, maxDist, conn8 = true, passable = null) {
  const n = w * h, dist = new Uint16Array(n).fill(65535), src = new Int32Array(n).fill(-1);
  const q = new Int32Array(n);
  let head = 0, tail = 0;
  for (let i = 0; i < n; i++) if (seed[i]) { dist[i] = 0; src[i] = i; q[tail++] = i; }
  const nb = conn8 ? N8 : N4;
  while (head < tail) {
    const p = q[head++], d = dist[p];
    if (d >= maxDist) continue;
    const x = p % w, y = (p - x) / w;
    for (let k = 0; k < nb.length; k++) {
      const nx = x + nb[k][0], ny = y + nb[k][1];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const np = ny * w + nx;
      if (dist[np] !== 65535) continue;
      if (passable && !passable[np]) continue;
      dist[np] = d + 1; src[np] = src[p]; q[tail++] = np;
    }
  }
  return { dist, src };
}

// 4-connected flood through `mask` starting from every mask pixel on the image border.
export function floodFromBorder(mask, w, h) {
  const out = new Uint8Array(w * h), q = new Int32Array(w * h);
  let tail = 0;
  const push = (p) => { if (mask[p] && !out[p]) { out[p] = 1; q[tail++] = p; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  for (let head = 0; head < tail; head++) {
    const p = q[head], x = p % w, y = (p - x) / w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (y > 0) push(p - w);
    if (y < h - 1) push(p + w);
  }
  return out;
}

// Connected components of a mask. Returns labels (0 = none, 1..count) and per-label stats
// sorted by label: area, bbox, pixel sums for centroids. Labels are assigned in scan order.
export function label(mask, w, h, conn8 = true) {
  const n = w * h, lab = new Int32Array(n), q = new Int32Array(n), stats = [null];
  const nb = conn8 ? N8 : N4;
  let count = 0;
  for (let s = 0; s < n; s++) {
    if (!mask[s] || lab[s]) continue;
    count++;
    let head = 0, tail = 0, area = 0, sx = 0, sy = 0;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    lab[s] = count; q[tail++] = s;
    while (head < tail) {
      const p = q[head++], x = p % w, y = (p - x) / w;
      area++; sx += x; sy += y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (let k = 0; k < nb.length; k++) {
        const nx = x + nb[k][0], ny = y + nb[k][1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const np = ny * w + nx;
        if (mask[np] && !lab[np]) { lab[np] = count; q[tail++] = np; }
      }
    }
    stats.push({ label: count, area, cx: sx / area, cy: sy / area, bbox: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } });
  }
  return { labels: lab, count, stats };
}

export function borderTouches(mask, w, h) {
  let n = 0;
  for (let x = 0; x < w; x++) n += (mask[x] ? 1 : 0) + (mask[(h - 1) * w + x] ? 1 : 0);
  for (let y = 1; y < h - 1; y++) n += (mask[y * w] ? 1 : 0) + (mask[y * w + w - 1] ? 1 : 0);
  return n;
}

export function alphaMask(img, minAlpha) {
  const n = img.w * img.h, m = new Uint8Array(n);
  for (let i = 0; i < n; i++) m[i] = img.data[i * 4 + 3] >= minAlpha ? 1 : 0;
  return m;
}

// Median of a numeric typed array or list (copied; input untouched).
export function median(values) {
  if (!values.length) return 0;
  const a = Float64Array.from(values).sort();
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

export function percentile(values, p) {
  if (!values.length) return 0;
  const a = Float64Array.from(values).sort();
  return a[Math.min(a.length - 1, Math.max(0, Math.round((p / 100) * (a.length - 1))))];
}
