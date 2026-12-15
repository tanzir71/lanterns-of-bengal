// Self-test cases without image fixtures: module scan, packer properties (fast-check), encode
// round trip, sampling bleed test, duplicates, checkerboards, manifest rules, ingest guards, the
// background-removal allow-list, prompt blocks against the docs, and config reasons.
import fs from 'node:fs';
import path from 'node:path';
import fc from 'fast-check';
import { scanModule } from './modscan.mjs';
import { packPages, renderLevel, halve } from './pack.mjs';
import { bleedTest } from './sampletest.mjs';
import { chooseEncoding } from './encode.mjs';
import { create, encodePng, crop } from './raster.mjs';
import { dhashTrimmed as dhash, hamming } from './quality.mjs';
import { checkerboard } from './smoke.mjs';
import { manifestFailures } from './context.mjs';
import { extractAlpha } from './alpha.mjs';
import { ingest } from './ingest.mjs';
import { GAMES_DIR, makePaths } from './paths.mjs';
import { readConfig, serialiseManifest } from './schema.mjs';

export async function otherCases(h, cfg, blocks, P) {
  const { F, t } = h;

  // Forbidden APIs in code-made modules.
  const okSrc = "// a lamp post\nexport default function build(THREE, opts) { const c = document.createElement('canvas'); return new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x8a9196 })); }\n";
  t('module scan: clean module passes', scanModule(okSrc, cfg).problems.length === 0, JSON.stringify(scanModule(okSrc, cfg).problems));
  const badCases = {
    "import * as T from 'three/webgpu';": 'webgpu', 'const m = new THREE.MeshStandardMaterial();': 'lit', 'scene.add(new THREE.PointLight());': 'light',
    'new THREE.TextureLoader().load(u);': 'loader', 'const r = Math.random();': 'random', 'const d = Date.now();': 'clock', "fetch('x');": 'network',
    'const n = new NodeMaterial();': 'node', 'window.x = 1;': 'page',
  };
  for (const [line, what] of Object.entries(badCases)) t(`module scan: ${what} fails`, scanModule(`${okSrc}${line}\n`, cfg).problems.length > 0, line);
  t('module scan: words in comments and strings do not trip it', scanModule(`${okSrc}// do not use Math.random or PointLight here\nconst s = 'fetch(Date)';\n`, cfg).problems.length === 0, '');

  // Packer: no overlaps, inside the page, padding kept, deterministic, aligned when asked.
  let packOk = true, detail = '';
  await fc.assert(fc.property(fc.array(fc.record({ w: fc.integer({ min: 1, max: 300 }), h: fc.integer({ min: 1, max: 300 }) }), { minLength: 1, maxLength: 40 }), fc.constantFrom(1, 4), (rects, A) => {
    const items = rects.map((r, i) => ({ id: `r${String(i).padStart(2, '0')}`, img: { w: r.w, h: r.h }, extrude: 0 }));
    const opts = { padding: A === 4 ? 4 : 2, align: A, maxPage: 1024, powerOfTwo: true };
    const a = packPages(items, opts), b = packPages([...items].reverse(), opts);
    if (JSON.stringify(a.pages.map((p) => p.frames.map((f) => [f.item.id, f.x, f.y]))) !== JSON.stringify(b.pages.map((p) => p.frames.map((f) => [f.item.id, f.x, f.y])))) { packOk = false; detail = 'not deterministic'; }
    for (const p of a.pages) {
      for (const f of p.frames) {
        if (f.x < opts.padding || f.y < opts.padding || f.x + f.item.img.w + opts.padding > p.w || f.y + f.item.img.h + opts.padding > p.h) { packOk = false; detail = 'outside the page or padding'; }
        if (f.x % A || f.y % A) { packOk = false; detail = 'not aligned'; }
        for (const g of p.frames) {
          if (g === f) continue;
          const gapX = Math.max(g.x - (f.x + f.item.img.w), f.x - (g.x + g.item.img.w)), gapY = Math.max(g.y - (f.y + f.item.img.h), f.y - (g.y + g.item.img.h));
          if (gapX < 2 * opts.padding && gapY < 2 * opts.padding) { packOk = false; detail = 'frames closer than twice the padding'; }
        }
      }
    }
    return true;
  }), { numRuns: 60, seed: 42 });
  t('packer: 60 random sets: inside, padded, aligned, deterministic', packOk, detail);

  // Sampling bleed: a neighbour without a gutter leaks at mip level 1; the configured gutter does not.
  const sprite = F.render(64, 64, F.clearBg, [F.disc(32, 32, 31, [230, 60, 40])]);
  const items = [{ id: 'a', img: sprite, extrude: 0 }, { id: 'b', img: sprite, extrude: 0 }];
  const leak = (padding, align, level) => {
    const pg = packPages(items, { padding, align, maxPage: 512, powerOfTwo: true }).pages[0];
    const chain = (it, L) => { let im = it.img; for (let k = 0; k < L; k++) im = halve(im); return im; };
    const page = renderLevel(pg, level, chain);
    return bleedTest(page, pg.frames.map((f) => ({ id: f.item.id, x: f.x >> level, y: f.y >> level, w: chain(f.item, level).w, h: chain(f.item, level).h })), (f) => chain(items.find((i) => i.id === f.id), level)).maxDiff;
  };
  const tight = leak(0, 1, 1), safe = leak(4, 4, 2);
  t('sampling bleed test: catches a missing gutter, passes the configured one', tight > 1 && safe <= cfg.pack.bleedTestMax, `no gutter ${tight}, 4-texel gutter at level 2: ${safe}`);

  // Encode round trip on a painted-like page: alpha never changes.
  const page = create(256, 128);
  const pic = F.render(120, 120, F.clearBg, F.rickshaw(120, 120));
  for (let y = 0; y < 120; y++) page.data.set(pic.data.subarray(y * 480, (y + 1) * 480), ((y + 4) * 256 + 4) * 4);
  const enc = await chooseEncoding(page, cfg.encode);
  t('encode: chosen setting keeps alpha exact and passes the gates', enc.ok && enc.metrics.alphaChanged === 0, `${enc.setting && enc.setting.name}, PSNR ${enc.metrics && enc.metrics.psnr}, edge p99 ${enc.metrics && enc.metrics.edgeCompositeP99}`);

  // Duplicates: a shifted copy is a duplicate; a different object is not.
  const one = F.render(300, 200, F.clearBg, F.rickshaw(300, 200)), shifted = F.render(300, 200, F.clearBg, F.rickshaw(300, 200, { x0: 300 * 0.12 + 3 })), other = F.render(300, 200, F.clearBg, F.cartTop(300, 200));
  const d1 = hamming(dhash(one), dhash(shifted)), d2 = hamming(dhash(one), dhash(other));
  t('duplicates: shifted copy caught, different object passes', d1 <= cfg.limits.duplicateHamming && d2 > cfg.limits.duplicateHamming, `copy ${d1} bits, other ${d2} bits`);

  // A painted checkerboard instead of transparency.
  const cb = F.render(200, 200, (x, y) => ((Math.floor(x / 10) + Math.floor(y / 10)) % 2 ? [255, 255, 255, 255] : [204, 204, 204, 255]), F.rickshaw(200, 200));
  t('painted checkerboard: detected', checkerboard(cb) && !checkerboard(F.render(200, 200, F.flatBg(F.MAGENTA), [])), '');

  // Manifest rules.
  const m = { version: 1, assets: [
    { id: 'veh-rickshaw', game: 'openworld', category: 'vehicle', kind: 'sprite', sizeMetres: { length: 2.4 }, anchor: 'centre', status: 'placeholder', source: 'image', references: [] },
    { id: 'prop-tin-house', game: 'scroller', category: 'prop', kind: 'sprite', chapter: 1, sizeMetres: { length: 5 }, anchor: 'base', status: 'placeholder', source: 'image', references: [] },
    { id: 'gnd-paddy', game: 'openworld', category: 'prop', kind: 'tile', sizeMetres: { width: 2 }, anchor: 'centre', status: 'candidate', source: 'image', references: [] },
    { id: 'Bad_Id', game: 'openworld', category: 'prop', kind: 'sprite', sizeMetres: { length: 1 }, anchor: 'centre', status: 'placeholder', source: 'image', references: [] },
  ] };
  const mf = manifestFailures(m, cfg, makePaths(path.join(GAMES_DIR, 'tmp', 'no-such-root'))).map((f) => `${f.id}:${f.check}`);
  t('manifest: good row passes', !mf.some((x) => x.startsWith('veh-rickshaw')), mf.join(' | '));
  t('manifest: missing sv, prefix-category clash, missing provenance and bad id all fail', mf.some((x) => x.startsWith('prop-tin-house:naming: side-view')) && mf.some((x) => x.startsWith('gnd-paddy:naming: prefix agrees')) && mf.some((x) => x.startsWith('gnd-paddy:manifest: file and provenance')) && mf.some((x) => x.startsWith('Bad_Id:naming')), mf.join(' | '));

  // Ingest guards in a scratch root under games/tmp/ (removed afterwards).
  const root = path.join(GAMES_DIR, 'tmp', 'selftest-root');
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(path.join(root, 'art-src'), { recursive: true });
  const ctx = { P: makePaths(root), cfg, manifest: { version: 1, assets: [{ ...m.assets[0], references: [], long: false, layer: 'albedo', tintable: false, alphaRoute: 'auto', kind: 'sprite' }] } };
  fs.writeFileSync(ctx.P.manifest, serialiseManifest(ctx.manifest));
  const src = path.join(root, 'generated.png');
  fs.writeFileSync(src, await encodePng(crop(one, 0, 0, 300, 200)));
  let missing = null, dup = null, okIngest = null;
  try { await ingest(ctx, { id: 'veh-rickshaw', from: path.join(root, 'none.png') }); } catch (e) { missing = e.message; }
  okIngest = await ingest(ctx, { id: 'veh-rickshaw', from: src, model: 'test', date: '2026-12-15' });
  try { await ingest(ctx, { id: 'veh-rickshaw', from: src, model: 'test' }); } catch (e) { dup = e.message; }
  t('ingest: missing file fails loudly, copy is versioned, a repeat is refused', /Nothing at/.test(missing || '') && okIngest.file.endsWith('veh-rickshaw-v1.png') && /byte-identical/.test(dup || ''), `${okIngest && okIngest.file}`);
  fs.rmSync(root, { recursive: true, force: true });
  try { fs.rmdirSync(path.dirname(root)); } catch { /* tmp/ holds other files: keep it */ }

  // Background-removal hook: refuses BRIA weights and unnamed models.
  const ext = async (command) => { try { await extractAlpha(one, 'external', { ...cfg.alpha, external: { command } }, { inputFile: 'x.png', tmpDir: '.' }); return 'ran'; } catch (e) { return e.message; } };
  t('external hook: not installed, BRIA and unnamed models refused', /not installed/.test(await ext([])) && /paid licence/.test(await ext(['rembg', 'i', '-m', 'bria-rmbg', '{in}', '{out}'])) && /name its model/.test(await ext(['rembg', 'i', '{in}', '{out}'])), '');

  // The fixed prompt blocks are the docs' blocks, line for line (when the docs are beside games/).
  const docs = path.join(GAMES_DIR, '..', 'docs');
  if (fs.existsSync(docs)) {
    const sv = fs.readFileSync(path.join(docs, 'scroller', 'ART.md'), 'utf8'), ow = fs.readFileSync(path.join(docs, 'openworld', 'ART.md'), 'utf8');
    const inDoc = (doc, lines) => doc.includes(lines.map((l) => `    ${l}`).join('\n'));
    t('prompt blocks match docs/scroller/ART.md and docs/openworld/ART.md verbatim', inDoc(sv, blocks.blocks.side.lines) && inDoc(sv, blocks.blocks.strip.lines) && inDoc(ow, blocks.blocks.top.lines) && inDoc(ow, blocks.blocks.tile.lines), '');
  } else t('prompt blocks vs docs: skipped (no ../docs beside games/)', true, 'run inside the repository to compare');

  // Every threshold carries a reason (readConfig refuses otherwise).
  let reasons = true;
  try { readConfig(P.config); } catch { reasons = false; }
  t('config: every value has a one-line reason', reasons && Object.keys(cfg._why).length > 60, `${Object.keys(cfg._why).length} reasons`);
}
