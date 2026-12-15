// Atlas pages per game, page group (chapter for the night walk) and texel set: pack, draw each mip
// level (open world), bleed the page as the last pixel step, run the sampling bleed test, encode
// WebP by measurement, write pages and a frame map into src/<game>/assets/.
import fs from 'node:fs';
import path from 'node:path';
import { packPages, renderLevel, halve } from './pack.mjs';
import { bleed } from './bleed.mjs';
import { bleedTest } from './sampletest.mjs';
import { chooseEncoding } from './encode.mjs';
import { create, blit, sha256, readImage } from './raster.mjs';
import { writeFileSafe, removeFileSafe } from './paths.mjs';

const up = (v, a) => Math.ceil(v / a) * a;

// Encoding a 2048 page at effort 6 takes seconds per candidate; an unchanged page reuses its file.
// The cache (tmp/, git-ignored) maps the raw page hash to the file hash it produced.
async function cachedEncoding(P, game, name, img, cfg) {
  const cacheFile = path.join(P.tmp, 'art-encode-cache.json');
  const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {};
  const rawHash = sha256(Buffer.concat([Buffer.from(JSON.stringify(cfg.encode)), Buffer.from(img.data.buffer, img.data.byteOffset, img.data.length)]));
  const file = path.join(P.assets(game), name), hit = cache[rawHash];
  if (hit && fs.existsSync(file) && sha256(fs.readFileSync(file)) === hit.sha256) return { buf: fs.readFileSync(file), setting: hit.setting, metrics: hit.metrics, ok: true, tried: [], cached: true };
  const enc = await chooseEncoding(img, cfg.encode);
  if (enc.ok) { cache[rawHash] = { sha256: sha256(enc.buf), setting: enc.setting, metrics: enc.metrics }; writeFileSafe(P, cacheFile, JSON.stringify(cache, null, 1) + '\n'); }
  return enc;
}

// entries: { id, frameId, set, group, img, kind, pivot, trimOffset, sourceSize, texelsPerMetre,
//            sizeMetres, source, status, category }
export async function buildAtlases(entries, game, cfg, P) {
  const g = cfg.pack.games[game];
  const failures = [], written = [], reports = [];
  const groups = new Map();
  for (const e of entries) { const k = `${e.group}-${e.set}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
  for (const [key, list] of [...groups.entries()].sort()) {
    const A = 1 << g.mipLevels;
    const items = list.map((e) => {
      // Frames are whole level-L texels: pad sprites right and bottom to a multiple of 2^L.
      let img = e.img;
      if (A > 1 && e.kind === 'sprite' && (img.w % A || img.h % A)) { const pad = create(up(img.w, A), up(img.h, A)); blit(pad, img, 0, 0); img = pad; }
      const seamless = e.kind === 'tile' || e.kind === 'strip';
      return { id: e.frameId, entry: e, img, extrude: seamless ? cfg.pack.extrude : 0, wrapX: seamless, wrapY: e.kind === 'tile' };
    });
    const packed = packPages(items, { padding: g.padding, align: Math.max(1, g.align), maxPage: cfg.pack.maxPage, powerOfTwo: cfg.pack.powerOfTwo });
    if (packed.error) { failures.push({ id: key, check: 'pages: fit', value: packed.error, limit: cfg.pack.maxPage, fix: 'Lower the texel density for very long assets (mark them long) or split the asset.' }); continue; }
    const maxPages = cfg.games[game].maxPages;
    if (packed.pages.length > maxPages) failures.push({ id: key, check: 'pages: count within budget', value: packed.pages.length, limit: maxPages, fix: 'Too many pages for one load group: split the chapter or lower texel density for backdrops.' });
    const frames = {};
    const pages = [];
    const encodings = [];
    for (const page of packed.pages) {
      // Level images per item: level 0 is the processed sprite; deeper levels are exact 2x2 boxes.
      const levels = new Map();
      const imageOf = (item, L) => {
        const k = item.id;
        if (!levels.has(k)) levels.set(k, [item.img]);
        const chain = levels.get(k);
        while (chain.length <= L) chain.push(halve(chain[chain.length - 1]));
        return chain[L];
      };
      const files = [];
      for (let L = 0; L <= g.mipLevels; L++) {
        const img = renderLevel(page, L, imageOf);
        const test = bleedTest(img, page.frames.map((f) => ({ id: f.item.id, x: f.x >> L, y: f.y >> L, w: imageOf(f.item, L).w, h: imageOf(f.item, L).h, wrapX: f.item.wrapX, wrapY: f.item.wrapY, extrude: f.item.extrude > 0 })), (f) => imageOf(page.frames.find((q) => q.item.id === f.id).item, L));
        if (test.maxDiff > cfg.pack.bleedTestMax) failures.push({ id: `${key}-${page.index}`, check: 'pages: no sampling bleed', value: `${test.maxDiff} at ${test.worstFrame}, level ${L}`, limit: cfg.pack.bleedTestMax, fix: 'Padding or alignment is too small for the mip levels used; raise pack.games padding.' });
        bleed(img, cfg.bleed); // last pixel step before encoding (sharp would zero it)
        const name = `atlas-${key}-${page.index}${L ? `-mip${L}` : ''}.webp`;
        const enc = await cachedEncoding(P, game, name, img, cfg);
        if (!enc.ok) failures.push({ id: `${key}-${page.index}`, check: 'encode: round trip', value: JSON.stringify(enc.tried.map((t) => [t.setting, t.psnr, t.edgeCompositeP99, t.alphaChanged])), limit: `psnr >= ${cfg.encode.limits.psnr}, edge p99 <= ${cfg.encode.limits.edgeCompositeP99}, alpha changed 0`, fix: 'No candidate setting passed; inspect the page.' });
        encodings.push(enc.setting ? enc.setting.name : 'none');
        if (enc.buf) written.push(writeFileSafe(P, path.join(P.assets(game), name), enc.buf));
        files.push({ level: L, image: name, w: img.w, h: img.h, bytes: enc.buf ? enc.buf.length : 0, sha256: enc.buf ? sha256(enc.buf) : null, bleedTest: test, encode: { setting: enc.setting && enc.setting.name, ...enc.metrics, cached: !!enc.cached, tried: enc.tried } });
      }
      pages.push({ index: page.index, image: files[0].image, w: page.w, h: page.h, sha256: files[0].sha256, mips: files.slice(1).map((f) => ({ level: f.level, image: f.image, w: f.w, h: f.h, sha256: f.sha256 })) });
      reports.push({ group: key, page: page.index, files: files.map((f) => ({ image: f.image, w: f.w, h: f.h, bytes: f.bytes, bleedTest: f.bleedTest, encode: f.encode })) });
      for (const f of page.frames) {
        const e = f.item.entry;
        const pivotFrame = { x: Math.round(e.pivot.x), y: Math.round(e.pivot.y) };
        frames[f.item.id] = {
          id: e.id, page: page.index, frame: { x: f.x, y: f.y, w: f.item.img.w, h: f.item.img.h }, rotated: false, trimmed: e.kind === 'sprite',
          sourceSize: e.sourceSize, spriteSourceSize: { x: e.trimOffset.x, y: e.trimOffset.y, w: f.item.img.w, h: f.item.img.h },
          pivot: { x: e.trimOffset.x + pivotFrame.x, y: e.trimOffset.y + pivotFrame.y }, pivotInFrame: pivotFrame,
          kind: e.kind, wrap: f.item.wrapX ? (f.item.wrapY ? 'xy' : 'x') : 'none', texelsPerMetre: e.texelsPerMetre, sizeMetres: e.sizeMetres,
          source: e.source, status: e.status,
        };
      }
    }
    const sortedFrames = Object.fromEntries(Object.keys(frames).sort().map((k) => [k, frames[k]]));
    const map = {
      meta: {
        app: 'lanterns-of-bengal tools/art', version: 1, game, group: key, texelsPerMetre: list[0].texelsPerMetre,
        encodings: [...new Set(encodings)].sort(), colorSpace: 'srgb-encoded, straight alpha in the file; upload premultiplied with NoColorSpace (see tools/art/README.md)',
        mipLevels: g.mipLevels, padding: g.padding, pages,
      },
      frames: sortedFrames,
    };
    written.push(writeFileSafe(P, path.join(P.assets(game), `atlas-${key}.json`), JSON.stringify(map, null, 2) + '\n'));
  }
  // Remove pages and maps this run did not write (a shrunk set), so reruns leave no stale files.
  const dir = P.assets(game);
  if (fs.existsSync(dir)) {
    const keep = new Set(written.map((f) => path.basename(f)));
    for (const f of fs.readdirSync(dir)) if (/^atlas-.*\.(webp|json)$/.test(f) && !keep.has(f)) removeFileSafe(P, path.join(dir, f));
  }
  return { failures, written, reports };
}

// For a machine without masters: check the committed atlases against the manifest without rebuilding.
export async function validateAtlases(P, manifest, cfg) {
  const failures = [], seen = new Set();
  for (const game of Object.keys(cfg.games)) {
    const dir = P.assets(game);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((x) => /^atlas-.*\.json$/.test(x)).sort()) {
      const map = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      for (const pg of map.meta.pages) {
        for (const lvl of [{ image: pg.image, w: pg.w, h: pg.h, sha256: pg.sha256 }, ...(pg.mips || [])]) {
          const file = path.join(dir, lvl.image);
          if (!fs.existsSync(file)) { failures.push({ id: f, check: 'pages: file present', value: lvl.image, limit: 'present', fix: 'Rebuild on the machine with the masters.' }); continue; }
          const buf = fs.readFileSync(file);
          if (sha256(buf) !== lvl.sha256) failures.push({ id: f, check: 'pages: hash matches frame map', value: lvl.image, limit: lvl.sha256.slice(0, 12), fix: 'The page and its frame map are out of step; rebuild.' });
          const img = await readImage(buf);
          if (img.w !== lvl.w || img.h !== lvl.h || img.w > cfg.pack.maxPage || img.h > cfg.pack.maxPage) failures.push({ id: f, check: 'pages: size', value: `${img.w}x${img.h}`, limit: `${lvl.w}x${lvl.h}, <= ${cfg.pack.maxPage}`, fix: 'Rebuild.' });
        }
      }
      for (const fr of Object.values(map.frames)) seen.add(fr.id);
    }
  }
  for (const r of manifest.assets) {
    if ((r.status === 'approved' || r.status === 'candidate') && !seen.has(r.id)) failures.push({ id: r.id, check: 'pages: every packed row has a frame', value: 'no frame', limit: 'a frame in an atlas', fix: 'Either its master is missing here (run npm run art where the masters are) or it failed its checks and was not packed (fix it, set it back to placeholder, or reject it).' });
  }
  return failures;
}
