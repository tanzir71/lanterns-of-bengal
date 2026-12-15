// Alpha bleed: give every transparent pixel a plausible edge colour so bilinear filtering, mipmaps
// and the lossy encoder's chroma subsampling never pull key colour or black into visible edges.
import { bfsDistance } from './grid.mjs';

export function bleed(img, cfg) {
  const { w, h, data } = img;
  const n = w * h;
  const filled = new Uint8Array(n);
  const weight = new Float32Array(n);
  let edgeR = 0, edgeG = 0, edgeB = 0, edgeW = 0;
  for (let i = 0; i < n; i++) {
    const a = data[i * 4 + 3];
    if (a > 0) { filled[i] = 1; weight[i] = a / 255; }
  }
  // Layered averaging: each ring takes the alpha-weighted mean of the already-filled ring inside it.
  const front = new Int32Array(n);
  const cols = new Float32Array(n * 3);
  for (let layer = 0; layer < cfg.layers; layer++) {
    let m = 0;
    for (let i = 0; i < n; i++) {
      if (filled[i]) continue;
      const x = i % w, y = (i - x) / w;
      let r = 0, g = 0, b = 0, s = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w || (dx === 0 && dy === 0)) continue;
          const q = yy * w + xx;
          if (!filled[q]) continue;
          const wt = weight[q];
          r += data[q * 4] * wt; g += data[q * 4 + 1] * wt; b += data[q * 4 + 2] * wt; s += wt;
        }
      }
      if (s > 0) { front[m] = i; cols[m * 3] = r / s; cols[m * 3 + 1] = g / s; cols[m * 3 + 2] = b / s; m++; }
    }
    if (!m) break;
    for (let k = 0; k < m; k++) {
      const i = front[k];
      data[i * 4] = Math.round(cols[k * 3]); data[i * 4 + 1] = Math.round(cols[k * 3 + 1]); data[i * 4 + 2] = Math.round(cols[k * 3 + 2]);
      filled[i] = 1; weight[i] = 1;
      if (layer === 0) { edgeR += cols[k * 3]; edgeG += cols[k * 3 + 1]; edgeB += cols[k * 3 + 2]; edgeW++; }
    }
  }
  // Beyond the layers: nearest filled colour for a few more pixels, then the mean edge colour, which
  // keeps far transparent areas flat (cheap to encode) and still free of black or key colour.
  const { src, dist } = bfsDistance(filled, w, h, cfg.nearestPx, true);
  const mean = edgeW ? [edgeR / edgeW, edgeG / edgeW, edgeB / edgeW].map(Math.round) : [128, 128, 128];
  let bled = 0;
  for (let i = 0; i < n; i++) {
    if (data[i * 4 + 3] > 0) continue;
    bled++;
    if (filled[i]) continue;
    const s = src[i];
    if (s >= 0 && dist[i] <= cfg.nearestPx) { data[i * 4] = data[s * 4]; data[i * 4 + 1] = data[s * 4 + 1]; data[i * 4 + 2] = data[s * 4 + 2]; }
    else { data[i * 4] = mean[0]; data[i * 4 + 1] = mean[1]; data[i * 4 + 2] = mean[2]; }
  }
  return { bledPx: bled, layers: cfg.layers, fillColour: mean };
}
