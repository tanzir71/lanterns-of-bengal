// Deterministic atlas packing (in-house MaxRects, best short side fit, no rotation).
// free-tex-packer-core 0.5.0 is not used: its extrusion is global and writes the sprite's average
// colour around trimmed frames, its compositing drops the colour under transparent pixels, it
// rotates by default and writes a fixed 0.5 pivot (edges research section 13, confirmed in its
// source). Here every frame owns a cell of its image plus `padding` texels per side (the gap
// between two frames is twice that), cells are aligned to `align` texels so a custom mip chain
// maps each frame to whole texels, and tiles carry wrapped extrusion inside their padding.
import { create } from './raster.mjs';

const up = (v, a) => Math.ceil(v / a) * a;

function maxRects(items, W, H, partial) {
  let free = [{ x: 0, y: 0, w: W, h: H }];
  const placed = [], skipped = [];
  for (const it of items) {
    let best = null;
    for (const f of free) {
      if (it.cw > f.w || it.ch > f.h) continue;
      const s = Math.min(f.w - it.cw, f.h - it.ch), l = Math.max(f.w - it.cw, f.h - it.ch);
      if (!best || s < best.s || (s === best.s && (l < best.l || (l === best.l && (f.y < best.y || (f.y === best.y && f.x < best.x)))))) best = { x: f.x, y: f.y, s, l };
    }
    if (!best) { if (!partial) return null; skipped.push(it); continue; }
    const r = { x: best.x, y: best.y, w: it.cw, h: it.ch };
    placed.push({ item: it, x: r.x, y: r.y });
    const next = [];
    for (const f of free) {
      if (r.x >= f.x + f.w || r.x + r.w <= f.x || r.y >= f.y + f.h || r.y + r.h <= f.y) { next.push(f); continue; }
      if (r.x > f.x) next.push({ x: f.x, y: f.y, w: r.x - f.x, h: f.h });
      if (r.x + r.w < f.x + f.w) next.push({ x: r.x + r.w, y: f.y, w: f.x + f.w - r.x - r.w, h: f.h });
      if (r.y > f.y) next.push({ x: f.x, y: f.y, w: f.w, h: r.y - f.y });
      if (r.y + r.h < f.y + f.h) next.push({ x: f.x, y: r.y + r.h, w: f.w, h: f.y + f.h - r.y - r.h });
    }
    free = next.filter((a, i) => !next.some((b, j) => j !== i && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (j < i || a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h)));
  }
  return { placed, skipped };
}

function sizes(maxPage, pot) {
  const steps = [];
  if (pot) for (let s = 64; s <= maxPage; s *= 2) steps.push(s); else for (let s = 64; s <= maxPage; s += 64) steps.push(s);
  const out = [];
  for (const w of steps) for (const h of steps) out.push([w, h]);
  return out.sort((a, b) => a[0] * a[1] - b[0] * b[1] || b[0] - a[0] || a[1] - b[1]);
}

// items: { id, img, extrude, wrapX, wrapY }. opts: { padding, align, maxPage, powerOfTwo }.
export function packPages(items, opts) {
  const p = opts.padding, A = opts.align;
  if (p % A) return { error: `padding ${p} must be a multiple of align ${A} so frames stay aligned` };
  const list = items.map((it) => ({ ...it, cw: up(it.img.w + 2 * p, A), ch: up(it.img.h + 2 * p, A) }));
  for (const it of list) {
    if (it.extrude > p) return { error: `${it.id}: extrusion ${it.extrude} needs padding of at least ${it.extrude}` };
    if (it.cw > opts.maxPage || it.ch > opts.maxPage) return { error: `${it.id} is ${it.img.w}x${it.img.h} texels; with ${p} texels of padding per side it does not fit a ${opts.maxPage} page` };
  }
  list.sort((a, b) => Math.max(b.cw, b.ch) - Math.max(a.cw, a.ch) || b.ch - a.ch || b.cw - a.cw || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const pages = [];
  let remaining = list;
  const candidates = sizes(opts.maxPage, opts.powerOfTwo);
  while (remaining.length) {
    let done = null;
    for (const [W, H] of candidates) { const r = maxRects(remaining, W, H, false); if (r) { done = { W, H, placed: r.placed }; break; } }
    if (!done) {
      const r = maxRects(remaining, opts.maxPage, opts.maxPage, true);
      remaining = r.skipped;
      const subset = r.placed.map((q) => q.item);
      for (const [W, H] of candidates) { const s = maxRects(subset, W, H, false); if (s) { done = { W, H, placed: s.placed }; break; } }
    } else remaining = [];
    pages.push(done);
  }
  return { pages: pages.map((pg, index) => ({ index, w: pg.W, h: pg.H, frames: pg.placed.map(({ item, x, y }) => ({ item, x: x + p, y: y + p })).sort((a, b) => (a.item.id < b.item.id ? -1 : 1)) })) };
}

// Draw one page level. Frames sit at (x >> L, y >> L) with the level's image of each item; tiles
// get wrapped (or clamped) extrusion around the frame, sprites nothing: their gutter stays
// transparent with RGB 0, which premultiplied sampling reads as nothing.
export function renderLevel(page, level, imageOf) {
  const W = page.w >> level, H = page.h >> level;
  const out = create(W, H);
  for (const f of page.frames) {
    const s = imageOf(f.item, level), e = f.item.extrude, fx = f.x >> level, fy = f.y >> level;
    for (let yy = -e; yy < s.h + e; yy++) {
      for (let xx = -e; xx < s.w + e; xx++) {
        const inside = xx >= 0 && yy >= 0 && xx < s.w && yy < s.h;
        const sx = inside ? xx : f.item.wrapX ? (xx + s.w) % s.w : Math.min(s.w - 1, Math.max(0, xx));
        const sy = inside ? yy : f.item.wrapY ? (yy + s.h) % s.h : Math.min(s.h - 1, Math.max(0, yy));
        const tx = fx + xx, ty = fy + yy;
        if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
        const sp = (sy * s.w + sx) * 4, dp = (ty * W + tx) * 4;
        out.data[dp] = s.data[sp]; out.data[dp + 1] = s.data[sp + 1]; out.data[dp + 2] = s.data[sp + 2]; out.data[dp + 3] = s.data[sp + 3];
      }
    }
  }
  return out;
}

// One mip level down: exact 2x2 box in premultiplied space, per sprite, so no neighbour can mix in.
export function halve(img) {
  const w = Math.max(1, img.w >> 1), h = Math.max(1, img.h >> 1), out = create(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const p = ((Math.min(img.h - 1, y * 2 + j)) * img.w + Math.min(img.w - 1, x * 2 + i)) * 4, al = img.data[p + 3];
      r += img.data[p] * al; g += img.data[p + 1] * al; b += img.data[p + 2] * al; a += al;
    }
    const q = (y * w + x) * 4;
    out.data[q + 3] = Math.round(a / 4);
    if (a) { out.data[q] = Math.round(r / a); out.data[q + 1] = Math.round(g / a); out.data[q + 2] = Math.round(b / a); }
  }
  return out;
}
