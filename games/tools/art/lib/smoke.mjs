// smoke: the A0 smoke test (docs/ART_BIBLE.md section 3 step 1). Measures the five test images and
// prints a verdict for the transparency route with the numbers behind it, plus the strip's seam.
// Expected files in dir= (default art-src/masters/_smoke/): smoke-1-* (rickshaw, transparent
// requested), smoke-2-* (same prompt on magenta), smoke-3-* (ground-top strip), smoke-4-* (tin wall
// swatch), smoke-5-* (banana plant).
import fs from 'node:fs';
import path from 'node:path';
import { load } from './context.mjs';
import { readImage } from './raster.mjs';
import { detectRoute } from './alpha.mjs';
import { processMaster } from './process.mjs';
import { seamError } from './seamless.mjs';
import { ArtError } from './args.mjs';

function histogram(img) {
  const b = { 'a=0': 0, '1-11': 0, '12-127': 0, '128-246': 0, '247-254': 0, 'a=255': 0 };
  for (let i = 3; i < img.data.length; i += 4) {
    const a = img.data[i];
    if (a === 0) b['a=0']++; else if (a < 12) b['1-11']++; else if (a < 128) b['12-127']++; else if (a < 247) b['128-246']++; else if (a < 255) b['247-254']++; else b['a=255']++;
  }
  const n = img.w * img.h;
  return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, +(v / n * 100).toFixed(2)]));
}

// A painted checkerboard instead of transparency: opaque, light, low saturation, two tones.
export function checkerboard(img) {
  const { w, h, data } = img;
  let light = 0, n = 0;
  const tones = new Map();
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (x > 8 && y > 8 && x < w - 8 && y < h - 8) continue;
    const p = (y * w + x) * 4, mx = Math.max(data[p], data[p + 1], data[p + 2]), mn = Math.min(data[p], data[p + 1], data[p + 2]);
    n++;
    if (data[p + 3] === 255 && mx - mn < 16 && mn > 150) { light++; const t = Math.round(mn / 16); tones.set(t, (tones.get(t) || 0) + 1); }
  }
  const top = [...tones.values()].sort((a, b) => b - a);
  return light / n > 0.9 && top.length >= 2 && top[1] > 0.2 * light;
}

export async function runSmoke(named) {
  const { P, cfg } = load(named);
  const dir = named.dir ? path.resolve(P.root, named.dir) : path.join(P.masters, '_smoke');
  if (!fs.existsSync(dir)) throw new ArtError(`No smoke-test folder at ${dir}. Put the five images there as smoke-1-*.png to smoke-5-*.png.`);
  const files = fs.readdirSync(dir).sort();
  const find = (n) => { const f = files.find((x) => x.startsWith(`smoke-${n}`)); return f ? path.join(dir, f) : null; };
  const results = {};
  const specs = {
    1: { kind: 'sprite', view: 'side', sizeMetres: { length: 2.4 } }, 2: { kind: 'sprite', view: 'side', sizeMetres: { length: 2.4 } },
    3: { kind: 'strip', view: 'side', sizeMetres: { length: 12.8 } }, 4: { kind: 'tile', view: 'tile', sizeMetres: { width: 2, length: 2 } },
    5: { kind: 'sprite', view: 'side', sizeMetres: { height: 3 } },
  };
  for (let n = 1; n <= 5; n++) {
    const f = find(n);
    if (!f) { console.log(`smoke-${n}: missing`); continue; }
    const img = await readImage(f);
    const det = n === 4 ? { route: 'opaque tile', why: 'tiles fill the frame' } : detectRoute(img, cfg.alpha, n === 3);
    const spec = { id: `smoke-${n}`, category: n === 4 ? 'wall' : 'prop', alphaRoute: 'auto', ...specs[n] };
    const res = await processMaster(img, spec, [{ name: 'smoke', texelsPerMetre: 160 }], cfg, { inputFile: f, tmpDir: P.tmp });
    const r = { file: path.basename(f), size: `${img.w}x${img.h}`, megapixels: +((img.w * img.h) / 1e6).toFixed(2), alpha: histogram(img), checkerboard: checkerboard(img), route: det.route, why: det.why, failures: res.failures.map((x) => `${x.check}: ${typeof x.value === 'object' ? JSON.stringify(x.value) : x.value}`), warnings: res.warnings.map((x) => x.check) };
    if (res.report.framing) r.margin = res.report.framing.minMarginFrac;
    if (res.report.edges) Object.assign(r, { halo: res.report.edges.haloLuma, partialRatio: res.report.partial.ratio, haze: res.report.haze.hazeFraction, spill: res.report.spill.fraction });
    if (n === 3 || n === 4) { r.seamAsDelivered = seamError(img, n === 4 ? 'tile' : 'strip').worst; r.seamAfterRepair = res.report.sets[0]?.seam?.after.worst; r.drift = res.report.sets[0]?.drift?.total; }
    results[n] = r;
    console.log(`smoke-${n} ${r.file}: ${r.size} (${r.megapixels} MP), detected route ${r.route}${r.checkerboard ? ', PAINTED CHECKERBOARD' : ''}`);
    console.log(`  alpha % ${JSON.stringify(r.alpha)}`);
    if (r.halo !== undefined) console.log(`  margin ${r.margin}, halo ${r.halo}, partial/perimeter ${r.partialRatio}, haze ${r.haze}, key-hue spill ${r.spill}`);
    if (r.seamAsDelivered !== undefined) console.log(`  seam ratio as delivered ${r.seamAsDelivered}, after repair ${r.seamAfterRepair}, lighting drift ${r.drift}`);
    for (const x of r.failures) console.log(`  FAIL ${x}`);
  }
  // Verdict: native if the transparent request came back with usable alpha and passes the alpha
  // checks; otherwise chroma if the magenta image keys cleanly; otherwise background removal.
  const alphaFails = (r) => r && r.failures.filter((x) => x.startsWith('alpha') || x.startsWith('framing'));
  let verdict, why;
  if (results[1] && results[1].route === 'native' && !results[1].checkerboard && alphaFails(results[1]).length === 0) { verdict = 'native alpha'; why = 'image 1 has a transparent border and passes every alpha and framing check'; }
  else if (results[2] && results[2].route === 'chroma' && alphaFails(results[2]).length === 0) { verdict = 'chroma key (magenta)'; why = `image 1 ${!results[1] ? 'missing' : results[1].checkerboard ? 'has a painted checkerboard' : results[1].route !== 'native' ? 'came back opaque' : 'failed: ' + alphaFails(results[1]).join('; ')}; image 2 keys cleanly`; }
  else { verdict = 'needs background removal (route 3)'; why = 'neither image passes; ask the owner to install rembg with BiRefNet'; }
  console.log(`\nVERDICT: ${verdict}\n  because ${why}`);
  console.log(`  set prompt.backgroundRoute in art-src/art.config.json to "${verdict.startsWith('native') ? 'transparent' : 'magenta'}" and record the result in the milestone plan.`);
  return verdict.startsWith('needs') ? 1 : 0;
}
