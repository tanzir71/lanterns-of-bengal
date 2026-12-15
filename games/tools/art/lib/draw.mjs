// Drawing for contact sheets and proof images: canvases, rectangles, "over" compositing and text
// labels rendered by sharp with the repository's own Inter font file (no system fonts, no italics).
import path from 'node:path';
import sharp from 'sharp';
import { GAMES_DIR } from './paths.mjs';

const FONT = {
  400: path.join(GAMES_DIR, 'node_modules', '@fontsource', 'inter', 'files', 'inter-latin-400-normal.woff'),
  700: path.join(GAMES_DIR, 'node_modules', '@fontsource', 'inter', 'files', 'inter-latin-700-normal.woff'),
};

export function canvas(w, h, rgb) {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { data[i * 4] = rgb[0]; data[i * 4 + 1] = rgb[1]; data[i * 4 + 2] = rgb[2]; data[i * 4 + 3] = 255; }
  return { w, h, data };
}

export function fillRect(dst, x0, y0, w, h, rgb, alpha = 1) {
  for (let y = Math.max(0, y0); y < Math.min(dst.h, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(dst.w, x0 + w); x++) {
    const p = (y * dst.w + x) * 4;
    for (let c = 0; c < 3; c++) dst.data[p + c] = Math.round(rgb[c] * alpha + dst.data[p + c] * (1 - alpha));
  }
}

// Straight-alpha source over an opaque destination (8-bit sRGB, like a browser).
export function over(dst, src, dx, dy) {
  for (let y = 0; y < src.h; y++) {
    const ty = y + dy;
    if (ty < 0 || ty >= dst.h) continue;
    for (let x = 0; x < src.w; x++) {
      const tx = x + dx;
      if (tx < 0 || tx >= dst.w) continue;
      const s = (y * src.w + x) * 4, d = (ty * dst.w + tx) * 4, a = src.data[s + 3] / 255;
      if (!a) continue;
      for (let c = 0; c < 3; c++) dst.data[d + c] = Math.round(src.data[s + c] * a + dst.data[d + c] * (1 - a));
    }
  }
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// A text label as an RGBA image. size is in pixels (72 dpi points).
export async function text(str, { size = 13, rgb = [220, 222, 228], bold = false } = {}) {
  const hex = '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
  const { data, info } = await sharp({
    text: { text: `<span foreground="${hex}">${esc(str)}</span>`, font: `Inter ${size}px`, fontfile: FONT[bold ? 700 : 400], rgba: true, dpi: 72 },
  }).raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.length) };
}

export async function label(dst, str, x, y, opts) {
  const t = await text(str, opts);
  over(dst, t, x, y);
  return t;
}

// Nearest-neighbour enlargement for edge close-ups (no smoothing, so pixels are shown as they are).
export function zoom(img, f) {
  const out = { w: img.w * f, h: img.h * f, data: new Uint8Array(img.w * f * img.h * f * 4) };
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
    const s = (Math.floor(y / f) * img.w + Math.floor(x / f)) * 4, d = (y * out.w + x) * 4;
    out.data[d] = img.data[s]; out.data[d + 1] = img.data[s + 1]; out.data[d + 2] = img.data[s + 2]; out.data[d + 3] = img.data[s + 3];
  }
  return out;
}

export async function scaleTo(img, w, h) {
  if (img.w === w && img.h === h) return img;
  const { data, info } = await sharp(Buffer.from(img.data.buffer, img.data.byteOffset, img.data.length), { raw: { width: img.w, height: img.h, channels: 4 } })
    .resize(Math.max(1, w), Math.max(1, h), { kernel: 'lanczos2', fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.length) };
}

export async function toPng(img) {
  return sharp(Buffer.from(img.data.buffer, img.data.byteOffset, img.data.length), { raw: { width: img.w, height: img.h, channels: 4 } })
    .png({ compressionLevel: 9, adaptiveFiltering: false }).toBuffer();
}
