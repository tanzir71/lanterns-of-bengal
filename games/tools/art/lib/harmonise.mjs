// Optional palette harmonise, Oklab, global and low amplitude (consistency research section 5):
// move mean lightness by at most 0.03 and scale chroma within 0.85 to 1.15, toward the statistics of
// the approved anchors of the category, at half strength. Never quantise painted art. The 95th
// percentile per-pixel change is reported; above the limit the asset should be regenerated instead.
import { oklab, oklabToSrgb } from './oklab.mjs';

export function colourStats(images) {
  let sL = 0, sC = 0, n = 0;
  for (const img of images) {
    const d = img.data;
    for (let i = 0; i < d.length; i += 4 * 2) {
      if (d[i + 3] !== 255) continue;
      const [L, a, b] = oklab(d[i], d[i + 1], d[i + 2]);
      sL += L; sC += Math.hypot(a, b); n++;
    }
  }
  return n ? { meanL: sL / n, meanC: sC / n, samples: n } : null;
}

export function harmonise(img, target, cfg) {
  if (!target) return { applied: false, reason: 'no approved anchors for this category yet', p95Change: 0 };
  const own = colourStats([img]);
  if (!own) return { applied: false, reason: 'no opaque pixels', p95Change: 0 };
  const dL = Math.max(-cfg.maxLShift, Math.min(cfg.maxLShift, (target.meanL - own.meanL) * cfg.strength));
  const k = Math.max(cfg.minChromaScale, Math.min(cfg.maxChromaScale, 1 + (target.meanC / own.meanC - 1) * cfg.strength));
  const d = img.data, changes = [];
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const [L, a, b] = oklab(d[i], d[i + 1], d[i + 2]);
    const rgb = oklabToSrgb(L + dL, a * k, b * k);
    const [L2, a2, b2] = oklab(rgb[0], rgb[1], rgb[2]);
    changes.push(Math.hypot(L2 - L, a2 - a, b2 - b));
    d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2];
  }
  changes.sort((x, y) => x - y);
  const mean = changes.reduce((s, v) => s + v, 0) / (changes.length || 1);
  return {
    applied: true, lightnessShift: +dL.toFixed(4), chromaScale: +k.toFixed(4),
    meanChange: +mean.toFixed(4), p95Change: +(changes[Math.floor(changes.length * 0.95)] || 0).toFixed(4),
  };
}
