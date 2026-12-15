// Trim and scale: size comes from the manifest (metres times texels per metre), never from the
// generator; one uniform factor, one high-quality premultiplied resize, measured afterwards.
import { alphaBounds, blit, create, crop, resize } from './raster.mjs';

// Which real dimension maps to each image axis for a view.
export function axisDims(view) {
  if (view === 'top' || view === 'tile') return { horizontal: 'width', vertical: 'length' };
  return { horizontal: 'length', vertical: 'height' }; // side view and strips
}

export function trimBounds(img, kind) {
  if (kind === 'tile') return { x: 0, y: 0, w: img.w, h: img.h };
  const b = alphaBounds(img, 1);
  if (!b) return null;
  if (kind === 'strip') return { x: 0, y: b.y, w: img.w, h: b.h };
  return b;
}

// Pixel targets for a row at a given texel density; the "fit" dimension sets the single factor.
export function plan(row, view, kind, trim, texelsPerMetre, cfg) {
  const ax = axisDims(view);
  const m = row.sizeMetres || {};
  const tW = m[ax.horizontal] !== undefined ? m[ax.horizontal] * texelsPerMetre : null;
  const tH = m[ax.vertical] !== undefined ? m[ax.vertical] * texelsPerMetre : null;
  if (tW === null && tH === null) return { error: `sizeMetres needs ${ax.horizontal} or ${ax.vertical} for a ${view} view` };
  let fit = row.fit;
  if (!fit) fit = tW !== null && (tH === null || tW >= tH) ? ax.horizontal : ax.vertical;
  // Baked code masters are already at an exact texel density: the factor is the density ratio
  // (1 for the full set), never re-derived from the manifest (that would resample by the model's
  // few-percent size error).
  if (row.masterTexelsPerMetre) {
    const k = texelsPerMetre / row.masterTexelsPerMetre;
    return { texelsPerMetre, fit: 'baked', factor: k, target: { w: trim.w * k, h: trim.h * k }, out: { w: Math.max(1, Math.round(trim.w * k)), h: Math.max(1, Math.round(trim.h * k)) }, aspectError: null, upscale: k > 1 + cfg.upscaleWarnAbove };
  }
  const s = fit === ax.horizontal ? tW / trim.w : tH / trim.h;
  if (!Number.isFinite(s) || s <= 0) return { error: `fit dimension "${fit}" is not given for a ${view} view` };
  let W = Math.max(1, Math.round(trim.w * s)), H = Math.max(1, Math.round(trim.h * s));
  if (kind === 'tile' && tW !== null && tH !== null) { W = Math.round(tW); H = Math.round(tH); }
  if (kind === 'strip' && tW !== null) W = Math.round(tW);
  const aspectError = tW !== null && tH !== null ? (trim.w / trim.h) / (tW / tH) - 1 : null;
  return {
    texelsPerMetre, fit, factor: s, target: { w: tW, h: tH }, out: { w: W, h: H },
    aspectError: aspectError === null ? null : +aspectError.toFixed(4),
    upscale: s > 1 + cfg.upscaleWarnAbove,
  };
}

// x and y scale must agree up to the half-pixel rounding of each axis.
export function uniformScale(trimW, trimH, W, H) {
  const sx = W / trimW, sy = H / trimH;
  const rel = Math.abs(sx / sy - 1);
  const allowed = 0.5 / W + 0.5 / H + 1e-9;
  return { sx: +sx.toFixed(5), sy: +sy.toFixed(5), relDiff: +rel.toFixed(5), allowed: +allowed.toFixed(5), ok: rel <= allowed };
}

// Seamless kinds are resized from a 3x wrapped copy so the edges resample against their wrap
// neighbours, then the centre is cut out: exact factor, no clamped edge.
export async function scaleImage(img, trim, p, kind, kernel) {
  const t = crop(img, trim.x, trim.y, trim.w, trim.h);
  if (t.w === p.out.w && t.h === p.out.h) return t;
  if (kind === 'sprite') return resize(t, p.out.w, p.out.h, kernel);
  const ny = kind === 'tile' ? 3 : 1;
  const big = create(t.w * 3, t.h * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < 3; i++) blit(big, t, i * t.w, j * t.h);
  const r = await resize(big, p.out.w * 3, p.out.h * ny, kernel);
  return crop(r, p.out.w, kind === 'tile' ? p.out.h : 0, p.out.w, p.out.h);
}

// Snap the faint ring that resampling leaves around edges (lanczos ringing) and near-opaque dips.
export function snapAlpha(img, lo, hi) {
  let low = 0, high = 0;
  const d = img.data;
  for (let i = 3; i < d.length; i += 4) {
    if (d[i] > 0 && d[i] <= lo) { d[i] = 0; low++; } else if (d[i] < 255 && d[i] >= hi) { d[i] = 255; high++; }
  }
  return { snappedLow: low, snappedHigh: high };
}
