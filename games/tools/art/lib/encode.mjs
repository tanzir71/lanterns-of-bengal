// WebP encoding chosen by measurement. Candidates (smallest files first) are encoded, decoded and
// compared with the pre-encode page; the first that passes the round-trip gates is used (edges
// research G9: no alpha value may change, alpha-weighted PSNR floor, edge composites over black
// and white within a p99 limit). exact: true keeps the bled colour under transparent pixels;
// without it libwebp rewrites that colour (measured: 14,600 hidden pixels moved by more than 16).
import sharp from 'sharp';
import { readImage } from './raster.mjs';

export async function encodeWebp(img, s) {
  return sharp(Buffer.from(img.data.buffer, img.data.byteOffset, img.data.length), { raw: { width: img.w, height: img.h, channels: 4 } })
    .webp({ lossless: !!s.lossless, quality: s.quality, alphaQuality: s.alphaQuality ?? 100, exact: !!s.exact, smartSubsample: !!s.smartSubsample, effort: s.effort ?? 4, preset: s.preset })
    .toBuffer();
}

// Edge composites are measured on partial-alpha pixels, the set the research calibrated the
// p99 limit on (E6). Opaque outline pixels next to the edge are covered by the PSNR floor; counting
// them too pushed every lossy page to p99 17 to 19 (4:2:0 chroma on dark outlines) and forced lossless.
export function compare(ref, dec) {
  const { w, h } = ref, n = w * h;
  let alphaChanged = 0, alphaMax = 0, se = 0, wsum = 0, hidden = 0;
  const comp = [];
  for (let i = 0; i < n; i++) {
    const p = i * 4, ar = ref.data[p + 3], ad = dec.data[p + 3];
    if (ar !== ad) { alphaChanged++; alphaMax = Math.max(alphaMax, Math.abs(ar - ad)); }
    if (ar === 0) {
      for (let c = 0; c < 3; c++) hidden = Math.max(hidden, Math.abs(ref.data[p + c] - dec.data[p + c]));
      continue;
    }
    const wgt = ar / 255;
    for (let c = 0; c < 3; c++) se += wgt * (ref.data[p + c] - dec.data[p + c]) ** 2;
    wsum += 3 * wgt;
    if (ar < 255) {
      let m = 0;
      for (const g of [0, 255]) for (let c = 0; c < 3; c++) {
        const r = (ref.data[p + c] * ar + g * (255 - ar)) / 255, d = (dec.data[p + c] * ad + g * (255 - ad)) / 255;
        m = Math.max(m, Math.abs(r - d));
      }
      comp.push(m);
    }
  }
  comp.sort((a, b) => a - b);
  const mse = wsum ? se / wsum : 0;
  return {
    alphaChanged, alphaMaxErr: alphaMax,
    psnr: mse ? +(10 * Math.log10((255 * 255) / mse)).toFixed(2) : 99,
    edgeCompositeP99: comp.length ? +comp[Math.floor(comp.length * 0.99)].toFixed(1) : 0,
    hiddenMaxErr: hidden,
  };
}

// Lossless is tried as well as the lossy ladder, and the smallest passing file wins: flat-colour
// code-made pages come out smaller lossless (and exact), painted pages smaller lossy. Within the
// lossy ladder the first passing quality is the smallest, so higher ones are not tried.
export async function chooseEncoding(img, cfg) {
  const tried = [];
  let best = null;
  const lossy = cfg.candidates.filter((s) => !s.lossless), lossless = cfg.candidates.filter((s) => s.lossless);
  const attempt = async (s) => {
    const buf = await encodeWebp(img, s);
    const m = compare(img, await readImage(buf));
    const ok = m.alphaChanged <= cfg.limits.alphaChanged && m.psnr >= cfg.limits.psnr && m.edgeCompositeP99 <= cfg.limits.edgeCompositeP99;
    tried.push({ setting: s.name, bytes: buf.length, ...m, ok });
    if (ok && (!best || buf.length < best.buf.length)) best = { buf, setting: s, metrics: m };
    return ok;
  };
  for (const s of lossless) await attempt(s);
  for (const s of lossy) if (await attempt(s)) break;
  return best ? { ...best, ok: true, tried } : { buf: null, ok: false, tried };
}
