// Self-test cases on synthetic images: every alpha, framing, mark, dimension and seam check, with
// good input that must pass and bad input that must fail, asserting the measured numbers.
import { uniformScale } from './scale.mjs';
import { cornerMark } from './measure.mjs';

export async function imageCases(h, cfg) {
  const { F, run, fails, warns, t, alphaAt } = h;
  const W = 480, H = 320, mag = F.MAGENTA;
  const bgN = F.flatBg(mag, 2);
  const L = cfg.limits;

  // 1. Clean object on magenta, with an enclosed window and spoke gaps.
  const clean = F.render(W, H, bgN, F.rickshaw(W, H));
  let r = await run(clean);
  const a = r.report.alpha;
  t('clean on magenta: passes every check', r.failures.length === 0, r.failures.map((f) => f.check).join('; '));
  t('clean: key estimated from the image', a.key[0] > 245 && a.key[1] < 8 && a.mode === 'difference', `key ${a.key}`);
  t('clean: enclosed window and spoke gaps cleared', a.holes.accepted >= 20 && alphaAt(r.cutout, W * 0.12 + W * 0.76 * 0.71, H * 0.86 - H * 0.16 * 3.1 + H * 0.16 * 1.25) === 0, `holes cleared ${a.holes.accepted}`);
  t('clean: soft edges, no key residue or spill', r.report.partial.ratio > 0.5 && r.report.partial.ratio < 2 && r.report.edges.residueFraction < 0.005 && r.report.spill.fraction < L.keyHueSpill, `partial ${r.report.partial.ratio}, residue ${r.report.edges.residueFraction}, spill ${r.report.spill.fraction}`);
  t('clean: base level, one shape, 2.4 m -> 384 texels', Math.abs(r.report.ground.tiltDeg) < 0.5 && r.report.components.components === 1 && r.sets[0].img.w === 384, `tilt ${r.report.ground.tiltDeg}, width ${r.sets[0].img.w}`);

  // 2. Backdrops: mild gradient passes; strong gradient and painted scene fail.
  const mild = F.render(W, H, (x, y) => [245 + Math.round(8 * (x / W - 0.5)), 10 + Math.round(4 * y / H), 238 - Math.round(10 * y / H), 255], F.rickshaw(W, H));
  r = await run(mild);
  t('mild gradient backdrop (realistic): keyed, passes', r.failures.length === 0 && r.report.alpha.plateRange > 4 && r.report.alpha.plateRange <= cfg.alpha.chroma.plateMaxRange, `plate range ${r.report.alpha.plateRange}`);
  const strong = F.render(W, H, (x, y) => [Math.round(255 - 150 * y / H), 0, Math.round(255 - 110 * y / H), 255], F.rickshaw(W, H));
  r = await run(strong);
  t('strong gradient backdrop: refused (no usable backdrop)', (fails(r, 'alpha: usable backdrop') || fails(r, 'alpha: a route that works')) && r.report.alpha.plateRange > cfg.alpha.chroma.plateMaxRange, `plate range ${r.report.alpha.plateRange}`);
  const R = F.rng(5);
  const scene = F.render(W, H, () => [Math.round(60 + R() * 120), Math.round(80 + R() * 100), Math.round(40 + R() * 80), 255], F.rickshaw(W, H));
  r = await run(scene);
  t('painted scene backdrop: no usable backdrop', r.report.alpha.route === 'external' || fails(r, 'alpha: usable backdrop'), `route ${r.report.alpha.route}`);

  // 3. Soft cast shadow on the key: removed as an explicit repair, reported; native: fails.
  const shadowShapes = [F.ellipse(W / 2, H * 0.86, W * 0.42, H * 0.035, [0, 0, 0, 0.45]), ...F.rickshaw(W, H, { window: false })];
  r = await run(F.render(W, H, bgN, shadowShapes));
  t('cast shadow on magenta: removed and reported', r.report.alpha.shadowRemovedPx > 300 && warns(r, 'alpha: generator shadow removed') && !fails(r, 'alpha: no painted cast shadow'), `removed ${r.report.alpha.shadowRemovedPx} px`);
  r = await run(F.render(W, H, F.clearBg, shadowShapes));
  t('cast shadow in native alpha: fails', fails(r, 'alpha: no painted cast shadow') || fails(r, 'framing: nothing below the foot-line'), r.failures.map((f) => f.check).join('; '));

  // 4. Key spill on the edge: despilled.
  const spilled = F.render(W, H, bgN, F.rickshaw(W, H));
  tint(spilled, 0.4);
  r = await run(spilled);
  let rawSpill = 0;
  for (let i = 0; i < spilled.data.length; i += 4) if (spilled.data[i] !== clean.data[i] || spilled.data[i + 1] !== clean.data[i + 1]) rawSpill++;
  t('key spill on the edge: unmixed and despilled, passes', rawSpill > 2000 && r.report.spill.fraction < L.keyHueSpill && r.failures.length === 0, `tinted px ${rawSpill}; after: spill ${r.report.spill.fraction}, despill fixed ${r.report.alpha.despill.pixelsFixed}, decontaminated ${r.report.alpha.decontaminatedPx}`);

  // 5. Interior colours near the key (fuchsia, deep pink): kept opaque, collision reported.
  r = await run(F.render(W, H, bgN, F.rickshaw(W, H, { nearKey: [225, 70, 165], nearKey2: [235, 25, 140] })));
  const pcx = W * 0.12 + W * 0.76 * 0.29, pcy = H * 0.86 - H * 0.16 * 3.1 + H * 0.16 * 1.25;
  t('near-key interior colours stay opaque', alphaAt(r.cutout, pcx, pcy) === 255 && alphaAt(r.cutout, W * 0.12 + W * 0.76 * 0.46, pcy) === 255 && !fails(r, 'alpha'), `alpha ${alphaAt(r.cutout, pcx, pcy)}`);
  t('near-key interior colours: collision warned', warns(r, 'alpha: subject colours clear of the key') && r.report.alpha.collision.coreFraction > L.keyCollisionCore, `core ${r.report.alpha.collision.coreFraction}`);

  r = await run(F.render(W, H, F.flatBg([0, 255, 0, 255], 2), F.rickshaw(W, H, { nearKey: [225, 70, 165], nearKey2: [235, 25, 140] })));
  t('the same pink subject on the green key: keyed, no collision, passes', r.report.alpha.key[1] > 245 && r.failures.length === 0 && !warns(r, 'alpha: subject colours clear of the key'), `key ${r.report.alpha.key}, core ${r.report.alpha.collision.coreFraction}`);

  // 6. Native alpha: clean passes; haze, glow, white matte, translucent interior.
  r = await run(F.render(W, H, F.clearBg, F.rickshaw(W, H, { window: false })));
  t('native alpha, clean: passes', r.report.alpha.route === 'native' && r.failures.length === 0, `${r.failures.map((f) => f.check).join('; ')} translucent ${r.report.haze.translucentInteriorFraction}`);
  r = await run(F.render(W, H, F.clearBg, [F.ellipse(W / 2, H / 2, W * 0.47, H * 0.45, [200, 205, 215, 0.12]), ...F.rickshaw(W, H, { window: false })]));
  t('native alpha with haze: fails', fails(r, 'alpha: no haze') || fails(r, 'alpha: partial-alpha band'), `haze ${r.report.haze.hazeFraction}, partial ${r.report.partial.ratio}`);
  r = await run(F.render(W, H, F.clearBg, [...F.rickshaw(W, H, { window: false }), F.disc(W * 0.7, H * 0.25, 44, [255, 225, 150, 0.35])]));
  t('native alpha with a painted glow: fails', fails(r, 'alpha: no baked glow') || fails(r, 'alpha: no haze') || fails(r, 'alpha: partial-alpha band'), `glow ${r.report.glow.excessL}, partial ${r.report.partial.ratio}`);
  const matted = F.render(W, H, F.clearBg, F.rickshaw(W, H, { window: false }));
  for (let i = 0; i < W * H; i++) { const p = i * 4, al = matted.data[p + 3] / 255; if (al > 0 && al < 1) for (let c = 0; c < 3; c++) matted.data[p + c] = Math.round(al * matted.data[p + c] + (1 - al) * 255); }
  r = await run(matted);
  t('native alpha matted on white: matte found and unmixed', r.report.alpha.matte.kind === 'white matte' && r.report.alpha.matte.repaired, `matte ${r.report.alpha.matte.fittedMatte}, edge distance ${r.report.alpha.matte.edgeToInteriorBefore} -> ${r.report.alpha.matte.edgeToInteriorAfter}`);
  const ghost = F.render(W, H, F.clearBg, F.rickshaw(W, H, { window: false }));
  for (let i = 3; i < ghost.data.length; i += 4) if (ghost.data[i] === 255) ghost.data[i] = 180;
  r = await run(ghost);
  t('native alpha, see-through interior: fails', fails(r, 'alpha: opaque interior'), `translucent ${r.report.haze.translucentInteriorFraction}`);

  // 7. Framing: touching the frame, two objects, specks, ground patch, tilt.
  r = await run(F.render(W, H, bgN, F.rickshaw(W, H, { x0: W * 0.3 })));
  t('object touching the frame: fails', fails(r, 'framing: not touching the frame') && r.report.framing.touching > 0, `border px ${r.report.framing.touching}`);
  r = await run(F.render(W, H, bgN, [...F.rickshaw(W, H, { x0: W * 0.04, len: W * 0.4 }), ...F.rickshaw(W, H, { x0: W * 0.55, len: W * 0.4 })]));
  t('two objects: fails "one object only"', fails(r, 'framing: one object only'), `${r.report.components.components} shapes`);
  const dots = []; const S = F.rng(9);
  for (let k = 0; k < 7; k++) dots.push(F.disc(20 + S() * (W - 40), 8 + S() * 40, 1.4, F.OUTLINE));
  r = await run(F.render(W, H, bgN, [...F.rickshaw(W, H), ...dots]));
  t('specks: 7 removed and counted, passes', r.report.components.specksRemoved === 7 && r.failures.length === 0, `removed ${r.report.components.specksRemoved}`);
  r = await run(F.render(W, H, bgN, [F.rect(W * 0.03, H * 0.86 - 2, W * 0.94, 14, [96, 122, 62]), ...F.rickshaw(W, H)]));
  t('painted ground patch: fails', fails(r, 'framing: no painted ground patch'), `overhang ${r.report.groundPatch.overhangFrac}`);
  r = await run(F.render(W, H, bgN, F.rickshaw(W, H, { liftRear: 12 })));
  t('tilted base (three-quarter view): fails', fails(r, 'framing: base on the ground line') && Math.abs(r.report.ground.tiltDeg) > L.tiltDeg, `tilt ${r.report.ground.tiltDeg} deg`);

  // 8. Dimensions: wrong aspect fails; non-uniform scaling is caught.
  r = await run(clean, { sizeMetres: { length: 2.4, height: 2.4 } });
  t('wrong aspect against the manifest: fails', fails(r, 'dimensions: aspect') && Math.abs(r.report.sets[0].aspectError) > L.aspect, `aspect error ${r.report.sets[0].aspectError}`);
  r = await run(clean, { sizeMetres: { length: 2.4, height: 1.45 } });
  t('aspect within tolerance: passes', !fails(r, 'dimensions'), `aspect error ${r.report.sets[0].aspectError}`);
  const bad = uniformScale(400, 300, 200, 160), good = uniformScale(400, 300, 200, 150);
  t('non-uniform scaling caught, uniform passes', !bad.ok && good.ok, `sx ${bad.sx} sy ${bad.sy}`);

  // 9. Top down: centred passes (and mirror-symmetric), off-centre fails.
  const T = 360;
  r = await run(F.render(T, T, bgN, F.cartTop(T, T)), { view: 'top', sizeMetres: { length: 2.4, width: 1.0 }, symmetric: true }, [{ name: 't', texelsPerMetre: 64 }]);
  t('top-down centred and symmetric: passes', r.failures.length === 0 && r.report.symmetry.mirrorIoU > 0.95, `offset ${JSON.stringify(r.report.centre.offsetFrac)}, IoU ${r.report.symmetry.mirrorIoU}`);
  r = await run(F.render(T, T, bgN, F.cartTop(T, T, { cx: T * 0.32, stick: true })), { view: 'top', sizeMetres: { width: 2.4 } }, [{ name: 't', texelsPerMetre: 64 }]);
  t('off-centre top-down object: fails', fails(r, 'framing: centre of mass') && Math.abs(r.report.centre.offsetFrac.x) > L.comOffset, `offset ${r.report.centre.offsetFrac.x}`);

  // 10. A generator's corner star, keyed and on an opaque sheet.
  r = await run(F.render(W, H, bgN, [...F.rickshaw(W, H), F.star(W - 20, H - 20, 15, [240, 240, 236])]));
  t('corner star mark: fails', fails(r, 'marks: no corner star'), JSON.stringify(r.report.marks));
  const sheet = F.render(W, H, () => [30, 30, 38, 255], [F.star(W - 24, H - 24, 18, [205, 205, 210, 0.7])]);
  t('corner star on an opaque dark sheet: found', cornerMark(sheet, cfg.measure).marks.length === 1, '');
  t('no mark on a clean sheet', cornerMark(F.render(W, H, () => [30, 30, 38, 255], []), cfg.measure).marks.length === 0, '');

  // 11. Key residue: an opaque key-tinted rim outside the outline survives keying and is caught.
  const rim = F.render(W, H, bgN, [F.poly([[W * 0.12, H * 0.48], [W * 0.92, H * 0.6], [W * 0.92, H * 0.68], [W * 0.12, H * 0.68]], [230, 30, 215]), ...F.rickshaw(W, H)]);
  r = await run(rim);
  t('key-coloured rim: fails residue or spill', fails(r, 'alpha: no key-colour residue') || fails(r, 'alpha: no key-hue spill'), `residue ${r.report.edges.residueFraction}, spill ${r.report.spill.fraction}`);

  // 12. Strips and tiles: seam repaired; seamless untouched; lighting ramp fails.
  const stripSpec = { kind: 'strip', view: 'side', sizeMetres: { length: 4 } };
  r = await run(F.strip(900, 300, false, 3, 0, [0.2, 0.8]), stripSpec);
  const sm = r.report.sets[0].seam;
  t('strip with a visible seam: repaired, passes', sm.before.worst > L.seamRatio && sm.after.worst <= L.seamRatioWarn && !fails(r, 'tiles'), `seam ${sm.before.worst} -> ${sm.after.worst} (${sm.method})`);
  r = await run(F.strip(900, 300, true, 3, 0, [0.2, 0.8]), stripSpec);
  t('seamless strip: already seamless', r.report.sets[0].seam.before.worst <= L.seamRatioWarn && !fails(r, 'tiles'), `seam ${r.report.sets[0].seam.before.worst}`);
  r = await run(F.strip(900, 300, true, 3, 60, [0.2, 0.8]), stripSpec);
  t('strip with a lighting ramp: fails even lighting', fails(r, 'tiles and strips: even lighting'), `drift ${r.report.sets[0].drift.total}`);
  r = await run(F.strip(256, 256, false), { kind: 'tile', view: 'tile', category: 'ground', sizeMetres: { width: 2, length: 2 } }, [{ name: 't', texelsPerMetre: 64 }]);
  t('tile: both axes repaired to 128 px', r.sets[0].img.w === 128 && r.report.sets[0].seam.after.y && r.report.sets[0].seam.after.worst <= L.seamRatio, `seam ${r.report.sets[0].seam.before.worst} -> ${r.report.sets[0].seam.after.worst}`);
}

// Tint the outer 2 px of the object toward the key (spill), in place, on an opaque image.
function tint(img, amount) {
  const { w, h, data } = img;
  const isKey = (p) => data[p] > 230 && data[p + 1] < 25 && data[p + 2] > 230;
  const near = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = (y * w + x) * 4;
    if (isKey(p)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && xx >= 0 && yy < h && xx < w && isKey((yy * w + xx) * 4)) near[y * w + x] = 1; }
  }
  for (let i = 0; i < w * h; i++) if (near[i]) { const p = i * 4; data[p] += (255 - data[p]) * amount; data[p + 1] *= 1 - amount; data[p + 2] += (255 - data[p + 2]) * amount; }
}
