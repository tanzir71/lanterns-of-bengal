// Raw RGBA images: { w, h, data: Uint8Array } with straight (non-premultiplied) alpha.
// Plain typed-array loops; sharp is used only for decode, resize and encode.
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';

sharp.cache(false); // no cross-call caching: each call sees exactly the bytes it is given

export function create(w, h, rgba = [0, 0, 0, 0]) {
  const data = new Uint8Array(w * h * 4);
  if (rgba.some((v) => v !== 0)) for (let i = 0; i < w * h; i++) data.set(rgba, i * 4);
  return { w, h, data };
}

export function clone(img) {
  return { w: img.w, h: img.h, data: new Uint8Array(img.data) };
}

export async function readImage(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.channels !== 4) throw new Error(`expected 4 channels, got ${info.channels}`);
  return { w: info.width, h: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.length) };
}

export async function readImageMeta(file) {
  const m = await sharp(file).metadata();
  return { width: m.width, height: m.height, channels: m.channels, hasAlpha: !!m.hasAlpha, format: m.format };
}

function rawOpts(img) {
  return { raw: { width: img.w, height: img.h, channels: 4 } };
}

// PNG without metadata; zlib output is deterministic for the same pixels and settings.
export async function encodePng(img) {
  return sharp(Buffer.from(img.data.buffer, img.data.byteOffset, img.data.length), rawOpts(img))
    .png({ compressionLevel: 9, adaptiveFiltering: false, palette: false })
    .toBuffer();
}

export async function encodeRgbPng(rgb, w, h) {
  return sharp(Buffer.from(rgb.buffer, rgb.byteOffset, rgb.length), { raw: { width: w, height: h, channels: 3 } })
    .png({ compressionLevel: 9, adaptiveFiltering: false })
    .toBuffer();
}

export function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function sha256File(file) {
  return sha256(fs.readFileSync(file));
}

// Resize once with sharp. sharp premultiplies by alpha before resampling and un-premultiplies after
// (measured: hidden RGB under alpha 0 never reaches edge pixels), so this is a premultiplied-space resize.
export async function resize(img, w, h, kernel) {
  const { data, info } = await sharp(Buffer.from(img.data.buffer, img.data.byteOffset, img.data.length), rawOpts(img))
    .resize(w, h, { kernel, fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.length) };
}

export function crop(img, x0, y0, w, h) {
  const out = create(w, h);
  for (let y = 0; y < h; y++) {
    const sy = y + y0;
    if (sy < 0 || sy >= img.h) continue;
    for (let x = 0; x < w; x++) {
      const sx = x + x0;
      if (sx < 0 || sx >= img.w) continue;
      const s = (sy * img.w + sx) * 4, d = (y * w + x) * 4;
      out.data[d] = img.data[s]; out.data[d + 1] = img.data[s + 1];
      out.data[d + 2] = img.data[s + 2]; out.data[d + 3] = img.data[s + 3];
    }
  }
  return out;
}

// Raw copy: keeps the RGB under transparent pixels (sharp's composite does not).
export function blit(dst, src, dx, dy) {
  for (let y = 0; y < src.h; y++) {
    const ty = y + dy;
    if (ty < 0 || ty >= dst.h) continue;
    const x0 = Math.max(0, -dx), x1 = Math.min(src.w, dst.w - dx);
    if (x1 <= x0) continue;
    dst.data.set(src.data.subarray((y * src.w + x0) * 4, (y * src.w + x1) * 4), (ty * dst.w + dx + x0) * 4);
  }
}

export function alphaBounds(img, minAlpha = 1) {
  let x0 = img.w, y0 = img.h, x1 = -1, y1 = -1;
  const d = img.data;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      if (d[(y * img.w + x) * 4 + 3] >= minAlpha) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// "Over" in 8-bit sRGB values, the way browsers and Canvas 2D composite.
export function over(img, bg) {
  const n = img.w * img.h, out = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = img.data[i * 4 + 3] / 255;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(img.data[i * 4 + c] * a + bg[c] * (1 - a));
  }
  return out;
}

export function alphaView(img) {
  const n = img.w * img.h, out = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = img.data[i * 4 + 3];
  return out;
}

// Exact integer box reduction in premultiplied space (used for 4x supersampled bakes).
// Input may be premultiplied already (a WebGL read-back) or straight.
export function boxDownscale(img, f, inputPremultiplied) {
  const w = Math.floor(img.w / f), h = Math.floor(img.h / f), out = create(w, h);
  const s = img.data, o = out.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = 0; j < f; j++) {
        let p = ((y * f + j) * img.w + x * f) * 4;
        for (let i = 0; i < f; i++, p += 4) {
          const al = s[p + 3];
          if (inputPremultiplied) { r += s[p]; g += s[p + 1]; b += s[p + 2]; } else { r += s[p] * al / 255; g += s[p + 1] * al / 255; b += s[p + 2] * al / 255; }
          a += al;
        }
      }
      const q = (y * w + x) * 4, n = f * f;
      o[q + 3] = Math.round(a / n);
      if (a > 0) {
        o[q] = Math.min(255, Math.round((r * 255) / a));
        o[q + 1] = Math.min(255, Math.round((g * 255) / a));
        o[q + 2] = Math.min(255, Math.round((b * 255) / a));
      }
    }
  }
  return out;
}

export function flipY(img) {
  const out = create(img.w, img.h), row = img.w * 4;
  for (let y = 0; y < img.h; y++) out.data.set(img.data.subarray(y * row, (y + 1) * row), (img.h - 1 - y) * row);
  return out;
}

export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`bad colour ${hex}`);
  const v = parseInt(m[1], 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function rgbToHex(c) {
  return '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

export function luma(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
