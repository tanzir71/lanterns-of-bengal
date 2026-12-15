// Sampling bleed test (edges research gate G10), in plain JS: bilinear samples in premultiplied
// space at each frame's edges (offsets of -0.5, -0.25, 0.25 and 0.5 texel across the edge) on the
// page, compared with the same sprite alone on a transparent canvas (tiles and strips: wrapped on
// their repeat axis, clamped to the edge on the other, as their extrusion does). Any
// difference above 1/255 means a neighbour or the gutter leaks into the frame.

function sampler(img, wrapX, wrapY, ox, oy, fw, fh, isolated, clamp) {
  // Returns premultiplied RGBA at texel coordinate (u, v) relative to the frame origin.
  const at = (x, y) => {
    if (isolated) {
      if (wrapX) x = ((x % fw) + fw) % fw; else if (clamp) x = Math.min(fw - 1, Math.max(0, x));
      if (wrapY) y = ((y % fh) + fh) % fh; else if (clamp) y = Math.min(fh - 1, Math.max(0, y));
      if (x < 0 || y < 0 || x >= fw || y >= fh) return [0, 0, 0, 0];
    }
    const X = ox + x, Y = oy + y;
    if (X < 0 || Y < 0 || X >= img.w || Y >= img.h) return [0, 0, 0, 0];
    const p = (Y * img.w + X) * 4, a = img.data[p + 3];
    return [img.data[p] * a / 255, img.data[p + 1] * a / 255, img.data[p + 2] * a / 255, a];
  };
  return (u, v) => {
    const x = u - 0.5, y = v - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0;
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return a.map((_, k) => (a[k] * (1 - tx) + b[k] * tx) * (1 - ty) + (c[k] * (1 - tx) + d[k] * tx) * ty);
  };
}

// page: RGBA image of one level; frames: [{ id, x, y, w, h, wrapX, wrapY, extrude }] in this level's texels;
// isolatedOf(frame) gives the frame's own image at this level.
export function bleedTest(page, frames, isolatedOf) {
  let worst = 0, worstId = null, samples = 0;
  for (const f of frames) {
    const onPage = sampler(page, f.wrapX, f.wrapY, f.x, f.y, f.w, f.h, false);
    const alone = isolatedOf(f);
    const ref = sampler(alone, f.wrapX, f.wrapY, 0, 0, f.w, f.h, true, f.extrude); // extruded: clamp-to-edge alone
    const probe = (u, v) => {
      const s = onPage(u, v), r = ref(u, v);
      samples++;
      for (let k = 0; k < 4; k++) { const d = Math.abs(s[k] - r[k]); if (d > worst) { worst = d; worstId = f.id; } }
    };
    for (const off of [-0.5, -0.25, 0.25, 0.5]) {
      for (let t = 0; t < f.w; t++) { probe(t + 0.5, off); probe(t + 0.5, f.h + off); }
      for (let t = 0; t < f.h; t++) { probe(off, t + 0.5); probe(f.w + off, t + 0.5); }
    }
  }
  return { samples, maxDiff: +worst.toFixed(3), worstFrame: worstId };
}
