// Alpha routes. native: the generator's own alpha, snapped and checked for haze. chroma: key colour
// estimated from the border (chroma.mjs). rendered: baked code assets whose alpha is exact coverage.
// external: a hook that runs a background remover the owner installs (rembg with a BiRefNet model).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { clone, readImage } from './raster.mjs';
import { bfsDistance, percentile } from './grid.mjs';
import { chromaKey, estimatePlate } from './chroma.mjs';
import { ArtError } from './args.mjs';

// Decide the route from the pixels: an image whose border is transparent carries native alpha; an
// opaque image with a flat border is a chroma candidate; anything else needs background removal.
export function detectRoute(img, cfg, rowsOnly = false) {
  const { w, h, data } = img;
  const band = Math.max(2, Math.round(Math.min(w, h) * cfg.chroma.borderBandFrac));
  const borderAlpha = [];
  let transparent = 0;
  for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] < 255) transparent++;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += (y < band || y >= h - band) ? 1 : w - 1) borderAlpha.push(data[(y * w + x) * 4 + 3]);
  const borderMedian = percentile(borderAlpha, 50);
  const transparentFraction = transparent / (w * h);
  if (borderMedian <= cfg.native.borderAlphaMax && transparentFraction >= cfg.native.minTransparentFraction) {
    return { route: 'native', why: `border alpha median ${borderMedian}, ${(transparentFraction * 100).toFixed(1)}% of pixels not opaque` };
  }
  const pe = estimatePlate(img, cfg.chroma, rowsOnly);
  const desc = `key ${pe.key.join(',')} (${pe.mode}), plate range ${pe.plateRange}, border ${(pe.borderKeyLike * 100).toFixed(1)}% key-like`;
  if (pe.flat) return { route: 'chroma', why: `opaque backdrop: ${desc}`, plate: pe };
  return { route: 'external', why: `opaque and no usable backdrop (${desc}; limits: range ${cfg.chroma.plateMaxRange}, key-like ${cfg.chroma.borderKeyLikeMin * 100}%): needs background removal`, plate: pe };
}

export async function extractAlpha(img, route, cfg, opts = {}) {
  if (route === 'native') return nativeAlpha(img, cfg, 'native');
  if (route === 'rendered') return renderedAlpha(img, cfg);
  if (route === 'external') return externalAlpha(img, cfg, opts);
  if (route === 'chroma') {
    const res = chromaKey(img, cfg.chroma, opts.plate || estimatePlate(img, cfg.chroma));
    res.report.why = opts.why || 'manifest route';
    return res;
  }
  throw new ArtError(`Unknown alpha route "${route}".`);
}

// Snap near-0 and near-255 alpha (native opaque areas come back at 252 to 254), then look for a
// matte in the edge colours: fit C = a*F_in + (1 - a)*M over edge pixels (F_in = nearest solid
// colour) by least squares. M near white means edges were matted on white; M near black means the
// file holds premultiplied colour. Either is unmixed, and kept only if the edge-to-interior colour
// distance shrinks by more than half (edges research, section 3).
function nativeAlpha(img, cfg, routeName) {
  const out = clone(img);
  const { w, h, data } = out;
  const n = w * h, lo = cfg.native.snapLow, hi = cfg.native.snapHigh;
  let snappedLow = 0, snappedHigh = 0;
  for (let i = 0; i < n; i++) {
    const a = data[i * 4 + 3];
    if (a > 0 && a <= lo) { data[i * 4 + 3] = 0; snappedLow++; } else if (a < 255 && a >= hi) { data[i * 4 + 3] = 255; snappedHigh++; }
  }
  const solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) solid[i] = data[i * 4 + 3] === 255 ? 1 : 0;
  const { src } = bfsDistance(solid, w, h, cfg.native.matteFitPx, true);
  const num = [0, 0, 0];
  let den = 0, edges = 0;
  const dist = (p, q) => Math.max(Math.abs(data[p] - data[q]), Math.abs(data[p + 1] - data[q + 1]), Math.abs(data[p + 2] - data[q + 2]));
  let before = 0;
  for (let i = 0; i < n; i++) {
    const p = i * 4, a = data[p + 3] / 255;
    if (a === 0 || a === 1 || src[i] < 0) continue;
    const q = src[i] * 4;
    for (let c = 0; c < 3; c++) num[c] += (1 - a) * (data[p + c] - a * data[q + c]);
    den += (1 - a) * (1 - a);
    before += dist(p, q); edges++;
  }
  const M = den > 0 ? num.map((v) => v / den) : null;
  const matte = { edgePx: edges, fittedMatte: M ? M.map((v) => +v.toFixed(1)) : null, kind: 'none', edgeToInteriorBefore: edges ? +(before / edges).toFixed(2) : 0 };
  if (M && edges >= cfg.native.matteMinEdgePx) {
    const white = M.every((v) => v >= cfg.native.whiteMatteMin), black = M.every((v) => Math.abs(v) <= cfg.native.blackMatteMax);
    if (white || black) {
      const trial = clone(out), t = trial.data, Mc = white ? M : [0, 0, 0];
      let after = 0;
      for (let i = 0; i < n; i++) {
        const p = i * 4, a = t[p + 3] / 255;
        if (a === 0 || a === 1 || src[i] < 0) continue;
        for (let c = 0; c < 3; c++) t[p + c] = Math.max(0, Math.min(255, Math.round((t[p + c] - (1 - a) * Mc[c]) / a)));
        const q = src[i] * 4;
        after += Math.max(Math.abs(t[p] - t[q]), Math.abs(t[p + 1] - t[q + 1]), Math.abs(t[p + 2] - t[q + 2]));
      }
      matte.kind = white ? 'white matte' : 'premultiplied colour';
      matte.edgeToInteriorAfter = +(after / edges).toFixed(2);
      matte.repaired = after < before * 0.5;
      if (matte.repaired) data.set(t);
    }
  }
  return { img: out, report: { route: routeName, snappedLow, snappedHigh, matte } };
}

// Baked masters already carry exact coverage alpha from a 4x4 box reduction; nothing is snapped.
function renderedAlpha(img) {
  return { img: clone(img), report: { route: 'rendered', note: 'alpha is exact coverage from the bake; premultiplication was verified at read-back' } };
}

// Hook only: runs the command the owner configured (argument list, no shell), then treats the
// result as native alpha. Nothing here downloads or installs anything.
async function externalAlpha(img, cfg, opts) {
  const cmd = cfg.external.command;
  const safe = 'BiRefNet (birefnet-*, MIT), BEN2 base (MIT) or the anime segmentation model (isnet-anime, Apache-2.0)';
  if (!Array.isArray(cmd) || !cmd.length) {
    throw new ArtError('Alpha route "external" needs a background remover that is not installed.', {
      fix: `Ask the owner to install rembg (Python 3.11 to 3.13) with ${safe}, and set alpha.external.command in art-src/art.config.json, e.g. ["rembg","i","-m","birefnet-general","{in}","{out}"]. Or regenerate the image on a flat key colour.`,
    });
  }
  const joined = cmd.join(' ').toLowerCase();
  if (/bria|rmbg/.test(joined)) throw new ArtError(`alpha.external.command names a BRIA model (bria-rmbg, RMBG-1.4 or RMBG-2.0): their weights need a paid licence for commercial use. Use ${safe}.`);
  if (!/birefnet|ben2|isnet-anime|anime-seg/.test(joined)) throw new ArtError(`alpha.external.command must name its model explicitly (rembg's default is bria-rmbg, not licensed for commercial use). Use ${safe}.`);
  if (!opts.inputFile || !opts.tmpDir) throw new ArtError('external route needs the master file path');
  const outFile = path.join(opts.tmpDir, `external-${path.basename(opts.inputFile, path.extname(opts.inputFile))}.png`);
  fs.mkdirSync(opts.tmpDir, { recursive: true });
  const argv = cmd.map((a) => a.replace('{in}', opts.inputFile).replace('{out}', outFile));
  execFileSync(argv[0], argv.slice(1), { stdio: 'inherit' });
  const res = nativeAlpha(await readImage(outFile), cfg, 'external');
  res.report.command = cmd[0];
  return res;
}
