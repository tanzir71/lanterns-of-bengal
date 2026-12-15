// One master through the pipeline: alpha, shapes, measurements, trim, scale for each texel set,
// seamless repair for tiles and strips, harmonise (optional), bleed. This module measures and
// transforms; checks.mjs turns the numbers into failures and warnings.
import { clone } from './raster.mjs';
import { detectRoute, extractAlpha } from './alpha.mjs';
import { analyseComponents } from './components.mjs';
import { framing, groundContact, centreOfMass, haze, edgeQuality, paintedShadow, groundPatch, cornerMark } from './measure.mjs';
import { partialBand, skirt, glowLightness, keyHueSpill, straightCuts, symmetry, lightingDrift } from './quality.mjs';
import { trimBounds, plan, uniformScale, scaleImage, snapAlpha } from './scale.mjs';
import { makeSeamless } from './seamless.mjs';
import { harmonise } from './harmonise.mjs';
import { assess } from './checks.mjs';

// spec: { id, view, kind, category, sizeMetres, fit, alphaRoute, keyColour, merge, harmonise,
//         source, symmetric, innerPad }; sets: [{ name, texelsPerMetre }]
export async function processMaster(master, spec, sets, cfg, io = {}) {
  const r = { id: spec.id, source: spec.source || 'image', size: { w: master.w, h: master.h }, view: spec.view, kind: spec.kind };
  const isTile = spec.kind === 'tile', isStrip = spec.kind === 'strip', sprite = !isTile && !isStrip;

  // 1. Alpha over the whole image.
  let extracted, route = spec.alphaRoute || 'auto', why = 'manifest route';
  if (isTile) {
    extracted = { img: clone(master), report: { route: 'opaque tile', note: 'tiles fill the frame; alpha is not extracted' } };
    for (let i = 3; i < extracted.img.data.length; i += 4) extracted.img.data[i] = 255;
  } else {
    if (spec.source === 'code') route = 'rendered';
    let plate = null;
    if (route === 'auto') { const d = detectRoute(master, cfg.alpha, isStrip); route = d.route; why = `auto: ${d.why}`; plate = d.plate; }
    const plateInfo = plate ? { plateRange: plate.plateRange, borderKeyLike: plate.borderKeyLike, key: plate.key } : {};
    try {
      extracted = await extractAlpha(master, route, cfg.alpha, { plate, why, inputFile: io.inputFile, tmpDir: io.tmpDir });
    } catch (e) {
      // No usable route (an opaque image without a key backdrop, and no background remover).
      r.alpha = { route, why, error: e.message, ...plateInfo };
      return { failures: [{ id: spec.id, check: 'alpha: a route that works', value: `${route}: ${e.message}`, limit: 'native, chroma or an installed remover', fix: (e.details && e.details.fix) || 'Regenerate on a flat key colour.' }], warnings: [], report: r, sets: [] };
    }
    extracted.report.why = why;
  }
  r.alpha = extracted.report;
  let img = extracted.img;
  const key = route === 'chroma' ? r.alpha.key : null;
  // Key residue and key-hue spill only mean something when this pipeline keyed the image.
  const keys = key ? [key] : [];

  // 2. Framing before trimming; shapes, specks and holes.
  const fr = framing(img);
  r.framing = { borderPx: fr.borderPx, touching: isStrip ? topBottomTouch(img) : fr.borderPx, maxBorderAlpha: fr.maxBorderAlpha, margin: fr.margin, minMarginFrac: fr.minMarginFrac };
  if (!isTile && !fr.bounds) {
    return { failures: [{ id: spec.id, check: 'framing: empty', value: 0, limit: '>0 visible px', fix: 'Nothing survived alpha extraction. Check the alpha route.' }], warnings: [], report: r, sets: [] };
  }
  if (!isTile) {
    const comp = analyseComponents(img, cfg.components, spec.merge || {});
    img = comp.img;
    r.components = comp.report;
  }

  // 3. Measurements on the full-resolution cut-out.
  if (!isTile) {
    r.haze = haze(img, cfg.measure);
    r.edges = edgeQuality(img, keys, cfg.measure);
    r.spill = keyHueSpill(img, keys, cfg.measure);
    r.partial = partialBand(img);
    r.glow = glowLightness(img);
    r.shadow = paintedShadow(master, img, key, cfg.measure);
  }
  r.marks = cornerMark(isTile ? master : img, cfg.measure).marks;
  let pivotMaster = null;
  if (sprite && spec.view === 'side') {
    r.ground = groundContact(img, cfg.measure);
    r.skirt = skirt(img, r.ground.baseline);
    r.groundPatch = groundPatch(img, cfg.measure);
    pivotMaster = spec.pivotOverride || r.ground.pivot;
  } else if (sprite) {
    r.centre = centreOfMass(img);
    if (spec.symmetric) r.symmetry = symmetry(img);
    pivotMaster = spec.pivotOverride || r.centre.pivot;
  }

  // 4. Trim and scale, once per texel set, from the full-resolution cut-out.
  const trim = trimBounds(img, spec.kind);
  r.trim = trim;
  if (sprite) r.cuts = straightCuts(img, trim);
  const out = [];
  r.sets = [];
  for (const set of sets) {
    const p = plan(spec, isTile ? 'tile' : spec.view, spec.kind, trim, set.texelsPerMetre, cfg.scale);
    if (p.error) { r.sets.push({ set: set.name, error: p.error }); continue; }
    const s = { set: set.name, texelsPerMetre: set.texelsPerMetre, fit: p.fit, factor: +p.factor.toFixed(5), out: p.out, aspectError: p.aspectError, upscale: p.upscale };
    const horizontalFit = p.fit === 'baked' || p.fit === (spec.view === 'side' || isStrip ? 'length' : 'width');
    s.fitErrorPx = +Math.abs((horizontalFit ? p.out.w : p.out.h) - (horizontalFit ? p.target.w : p.target.h)).toFixed(2);
    s.uniform = uniformScale(trim.w, trim.h, p.out.w, p.out.h);
    let im = await scaleImage(img, trim, p, spec.kind, cfg.scale.kernel);
    if (!isTile) s.snap = snapAlpha(im, cfg.scale.snapLow, cfg.scale.snapHigh);
    if (isTile || isStrip) {
      const sm = makeSeamless(im, spec.kind, { ...cfg.seamless, driftLimit: cfg.limits.tileDrift, seamWarn: cfg.limits.seamRatioWarn });
      im = sm.img;
      s.seam = sm.report;
      s.drift = lightingDrift(im, spec.kind);
    }
    if (spec.harmonise ?? cfg.harmonise.enabled) s.harmonise = harmonise(im, io.paletteStats, cfg.harmonise);
    // Mip pages need frame sizes in whole level-L texels: pad right and bottom with transparency.
    const pad = spec.innerPad || 0;
    if (pad) im = padImage(im, pad);
    s.scaledEdges = isTile ? null : edgeQuality(im, keys, cfg.measure);
    const sx = p.out.w / trim.w, sy = p.out.h / trim.h;
    const pivot = pivotMaster ? { x: +((pivotMaster.x - trim.x) * sx + pad).toFixed(2), y: +((pivotMaster.y - trim.y) * sy + pad).toFixed(2) } : { x: im.w / 2, y: im.h / 2 };
    r.sets.push(s);
    out.push({
      ...set, img: im, pivot, report: s, innerPad: pad,
      trimOffset: { x: Math.round(trim.x * sx) - pad, y: Math.round(trim.y * sy) - pad },
      sourceSize: { w: Math.round(master.w * sx), h: Math.round(master.h * sy) },
    });
  }
  const { failures, warnings } = assess(r, { ...spec, allowNonFlat: io.allowNonFlat }, cfg);
  return { failures, warnings, report: r, sets: out, cutout: img };
}

function topBottomTouch(img) {
  let n = 0;
  for (let x = 0; x < img.w; x++) { if (img.data[x * 4 + 3]) n++; if (img.data[((img.h - 1) * img.w + x) * 4 + 3]) n++; }
  return n;
}

// Transparent margin inside the frame for parts that rotate and sprites a shader displaces.
function padImage(im, pad) {
  const out = { w: im.w + 2 * pad, h: im.h + 2 * pad, data: new Uint8Array((im.w + 2 * pad) * (im.h + 2 * pad) * 4) };
  for (let y = 0; y < im.h; y++) out.data.set(im.data.subarray(y * im.w * 4, (y + 1) * im.w * 4), ((y + pad) * out.w + pad) * 4);
  return out;
}
