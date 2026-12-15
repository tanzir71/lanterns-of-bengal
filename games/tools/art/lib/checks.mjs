// Turns measurements into failures and warnings. Every rule names the check (as in the validation
// table of docs/ART_BIBLE.md section 4, plus the research additions), the measured value, the limit
// and what to do. Warnings are printed but do not fail the run.

export function assess(r, spec, cfg) {
  const L = cfg.limits, failures = [], warnings = [];
  const fail = (check, value, limit, fix) => failures.push({ id: spec.id, check, value, limit, fix });
  const warn = (check, value, limit, fix) => warnings.push({ id: spec.id, check, value, limit, fix });
  const isTile = spec.kind === 'tile', isStrip = spec.kind === 'strip', sprite = !isTile && !isStrip;
  const soft = cfg.softAlphaCategories.includes(spec.category);

  if (r.alpha.route === 'chroma') {
    const a = r.alpha;
    if (!a.flat && !spec.allowNonFlat) fail('alpha: usable backdrop', `plate range ${a.plateRange}, border ${(a.borderKeyLike * 100).toFixed(1)}% key-like`, `range <= ${cfg.alpha.chroma.plateMaxRange}, >= ${cfg.alpha.chroma.borderKeyLikeMin * 100}% key-like`, 'The backdrop is not one key colour (strong gradient, painted scene, checkerboard or ground). Regenerate on a flat key, or use the external route.');
    if (a.collision.edgeFraction > L.keyCollisionEdge) fail('alpha: subject colours clear of the key', `${(a.collision.edgeFraction * 100).toFixed(1)}% of the silhouette`, `${L.keyCollisionEdge * 100}%`, 'Pink, purple or key-like colours touch the backdrop and lose edge opacity. Regenerate on the other key (green for pink subjects): set "keyColour": "green" in the row and run prompt again.');
    else if (a.collision.coreFraction > L.keyCollisionCore) warn('alpha: subject colours clear of the key', `${(a.collision.coreFraction * 100).toFixed(2)}% of the interior`, `${L.keyCollisionCore * 100}%`, 'Key-like colours inside the object are protected here, but prefer the other key for this subject.');
    if (a.shadowRemovedPx > 0) warn('alpha: generator shadow removed', `${a.shadowRemovedPx} px`, 0, 'A shadow on the backdrop was removed (explicit repair). Prompt "no cast shadow" next time.');
  }
  if ((r.alpha.route === 'native' || r.alpha.route === 'external') && r.alpha.matte?.repaired) {
    warn('alpha: edge matte repaired', `${r.alpha.matte.kind}: edge-to-interior ${r.alpha.matte.edgeToInteriorBefore} -> ${r.alpha.matte.edgeToInteriorAfter}`, 'none', 'Edges were unmixed from the fitted matte (explicit repair). Check the edge sheet.');
  }
  if (!isTile) {
    if (r.framing.touching > L.borderPx) fail('framing: not touching the frame', r.framing.touching, L.borderPx, 'The object runs off the image edge. Regenerate with a clear margin on every side.');
    else if (sprite && spec.source !== 'code' && r.framing.minMarginFrac < L.minMarginFrac) warn('framing: margin', r.framing.minMarginFrac, L.minMarginFrac, 'Thin margin: check the object is whole.');
    for (const o of r.components?.others || []) {
      fail(`framing: one object only (${o.kind})`, `${o.area} px (${(o.ratio * 100).toFixed(2)}% of main) at ${o.bbox.x},${o.bbox.y}`, o.kind === 'second object' ? `<${cfg.components.secondObjectFrac * 100}% of main` : `within ${r.components.mergeGapPx} px`,
        o.kind === 'second object' ? 'Two objects in one image: regenerate with one object. A parts sheet goes through the split command.' : 'A detached piece too far to merge automatically. If it belongs to the object (a flame, a wheel), add merge {gapPx, why} to the row.');
    }
    if (r.haze.hazeFraction > L.hazeFraction) fail('alpha: no haze', r.haze.hazeFraction, L.hazeFraction, 'Semi-transparent pixels far from the object (painted glow, mist or a soft matte). Regenerate without glow or mist.');
    if (!soft && r.haze.translucentInteriorFraction > L.translucentInterior) fail('alpha: opaque interior', r.haze.translucentInteriorFraction, L.translucentInterior, 'The object is partly see-through inside. Regenerate it fully opaque.');
    if (!soft && r.partial.ratio > L.partialRatio) fail('alpha: partial-alpha band', r.partial.ratio, L.partialRatio, 'Too many soft pixels per edge pixel: a glow, soft shadow or haze. Regenerate without them.');
    else if (!soft && r.partial.ratio > L.partialRatioWarn) warn('alpha: partial-alpha band', r.partial.ratio, L.partialRatioWarn, 'Softer edges than clean painted art; look at the edge sheet.');
    if (r.partial.ratio < L.partialRatioLow && spec.source !== 'code') warn('alpha: soft edges present', r.partial.ratio, L.partialRatioLow, 'Almost no partial alpha: a hard 1-bit edge that will stair-step. Check the alpha route.');
    if (r.glow.excessL > L.glowExcessL) fail('alpha: no baked glow', r.glow.excessL, L.glowExcessL, 'Soft pixels are much brighter than the object: a painted glow. Regenerate with "no glow"; light is drawn by the game.');
    if (r.edges.residueFraction > L.residueFraction) fail('alpha: no key-colour residue', r.edges.residueFraction, L.residueFraction, 'Key colour survives on the edge. Check the key estimate, or regenerate with a cleaner backdrop.');
    if (r.spill.fraction > L.keyHueSpill) fail('alpha: no key-hue spill', r.spill.fraction, L.keyHueSpill, 'The edge carries the key hue (a magenta or green fringe). Regenerate; never ask for key colours in the subject.');
    if (r.edges.haloLuma > L.haloLuma) fail('alpha: no light halo', r.edges.haloLuma, L.haloLuma, 'A pale rim around the object (a white or grey matte). Regenerate, or use the chroma route.');
    if (r.shadow.shadowFraction > L.shadowFraction) fail('alpha: no painted cast shadow', r.shadow.shadowFraction, L.shadowFraction, 'A painted shadow or darkened backdrop. Regenerate with "no cast shadow"; shadows are drawn by the game.');
  }
  if (r.marks.length) fail('marks: no corner star', r.marks.map((m) => `${m.corner} ${m.w}x${m.h} at ${m.x},${m.y}`).join('; '), 'none', "A generator's mark in a corner. Regenerate; never paint over it.");
  if (sprite && spec.view === 'side' && r.ground) {
    const g = r.ground;
    if (g.supportLenFrac >= L.tiltMinSupportFrac && Math.abs(g.tiltDeg) > L.tiltDeg) fail('framing: base on the ground line', `${g.tiltDeg} deg`, `${L.tiltDeg} deg`, 'The object rests on a slanted line (three-quarter view or a tilted drawing). Regenerate as a strict side elevation.');
    if (r.skirt.fraction > L.skirtFraction) fail('framing: nothing below the foot-line', r.skirt.fraction, L.skirtFraction, 'Soft pixels below the lowest solid row: a painted shadow or ground. Regenerate with "no ground, no cast shadow".');
    const gp = r.groundPatch, unlike = gp.bandL < L.groundDarkL || (gp.bandChroma > 0.04 && gp.hueDiffDeg > L.groundHueDiffDeg);
    if (gp.overhangFrac > L.groundOverhang && gp.bottomFill >= L.groundBottomFill && unlike) fail('framing: no painted ground patch', r.groundPatch.overhangFrac, L.groundOverhang, 'A strip of painted ground under the object. Regenerate with "no ground".');
  }
  if (sprite && spec.view === 'top' && r.centre) {
    const o = r.centre.offsetFrac;
    if (Math.abs(o.x) > L.comOffset || Math.abs(o.y) > L.comOffset) fail('framing: centre of mass near the centre', o, L.comOffset, 'The object is lopsided against its bounds (an extra piece, a shadow, a cut part). Regenerate centred and whole.');
    if (spec.symmetric && r.symmetry) {
      if (Math.abs(r.symmetry.axisFromVerticalDeg) > L.symmetryAxisDeg) fail('projection: nose up', `${r.symmetry.axisFromVerticalDeg} deg`, `${L.symmetryAxisDeg} deg`, 'The long axis is not vertical. Regenerate with the front pointing straight up.');
      if (r.symmetry.mirrorIoU < L.mirrorIoU) fail('projection: straight down (mirror symmetry)', r.symmetry.mirrorIoU, L.mirrorIoU, 'Left and right halves differ: probably a three-quarter view showing one side. Regenerate looking straight down.');
    }
  }
  if (sprite && r.cuts) {
    const worst = Math.max(r.cuts.top, r.cuts.left, r.cuts.right);
    if (worst > L.straightCut) warn('framing: straight cut', r.cuts, L.straightCut, 'A long straight solid edge: check the object is not cropped (boxy objects can trip this).');
  }
  for (const [k, s] of (r.sets || []).entries()) {
    if (s.error) { fail('dimensions: real size', s.error, '', 'Fix sizeMetres in the manifest row.'); continue; }
    if (s.aspectError !== null && k === 0) { // the same for every texel set
      const a = Math.abs(s.aspectError), pct = `${(s.aspectError * 100).toFixed(1)}%`;
      if (a > L.aspect) fail('dimensions: aspect matches the manifest', pct, `${L.aspect * 100}%`, "The drawing's proportions differ from the real size in the row. Check sizeMetres; if it is right, regenerate. Never stretch.");
      else if (a > L.aspectWarn) warn('dimensions: aspect matches the manifest', pct, `${L.aspectWarn * 100}%`, 'Proportions differ noticeably from the manifest.');
    }
    if (s.fitErrorPx > L.dimPx) fail('dimensions: real size times scale', s.fitErrorPx, L.dimPx, 'Internal sizing error; report it.');
    if (sprite && !s.uniform.ok) fail('dimensions: equal x and y scale', `${s.uniform.sx} vs ${s.uniform.sy}`, `within ${s.uniform.allowed}`, 'Non-uniform scaling; report it.');
    if (s.upscale) warn('dimensions: enlarged', s.factor, 1 + cfg.scale.upscaleWarnAbove, 'The master is smaller than the texel density needs; it will look soft.');
    if (s.seam) {
      if (s.seam.after.worst > L.seamRatio) fail('tiles and strips: seam', s.seam.after.worst, L.seamRatio, 'The repaired join still shows. The swatch is probably not uniform (a light gradient or a large feature); regenerate.');
      else if (s.seam.after.worst > L.seamRatioWarn) warn('tiles and strips: seam', s.seam.after.worst, L.seamRatioWarn, 'Look at the tiled view on the contact sheet.');
      if (s.drift.total > L.tileDrift) fail('tiles and strips: even lighting', `${s.drift.total} (as delivered ${s.seam.driftBefore})`, L.tileDrift, 'Brightness drifts across the swatch and will tile into stripes. Regenerate with flat, even light.');
    }
    if (s.harmonise && s.harmonise.p95Change > cfg.harmonise.maxP95Change) fail('harmonise: gentle', s.harmonise.p95Change, cfg.harmonise.maxP95Change, 'The palette correction is too strong; regenerate instead (research: larger corrections damage painted art).');
  }
  return { failures, warnings };
}
