// ingest: copy a generated image into art-src/masters/<game>/<category>/<id>-v<n>.png with its
// hash and provenance. Codex's tool can report success without saving a file, so the file must
// exist, decode and be new. status: what exists, what is missing, what failed last time.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ArtError, today, checkDate } from './args.mjs';
import { sha256, encodePng, readImage } from './raster.mjs';
import { writeFileSafe, rel } from './paths.mjs';
import { serialiseManifest } from './schema.mjs';
import { walk, masterPath, modulePath } from './context.mjs';
import { readRecordedPrompt } from './prompt.mjs';

// PNG chunk walk: is there a C2PA manifest (caBX), and which generator does it name?
export function c2paInfo(buf) {
  if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504e47) return { present: false };
  let o = 8;
  while (o + 8 <= buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8);
    if (type === 'caBX') {
      const body = buf.toString('latin1', o + 8, o + 8 + Math.min(len, 65536));
      const m = /(Google C2PA[ -~]{0,60}|OpenAI[ -~]{0,40}|ChatGPT[ -~]{0,40})/.exec(body);
      return { present: true, generator: m ? m[1].replace(/[^ -~]/g, '').trim().slice(0, 80) : undefined };
    }
    if (type === 'IEND') break;
    o += 12 + len;
  }
  return { present: false };
}

export async function ingest(ctx, named) {
  const { P, manifest } = ctx;
  const id = named.id, from = named.from;
  const row = manifest.assets.find((r) => r.id === id);
  if (!row) throw new ArtError(`No manifest row "${id}". Add it (status "placeholder", with game, category, sizeMetres and anchor) before ingesting.`);
  if (!from || !fs.existsSync(from)) throw new ArtError(`Nothing at from=${from}. The image tool can report success without saving: check its generated_images folder, or generate again.`);
  const bytes = fs.readFileSync(from);
  let meta;
  try { meta = await sharp(bytes).metadata(); } catch (e) { throw new ArtError(`${from} does not decode as an image (${e.message}). Generate again.`); }
  const hash = sha256(bytes);
  // A repeat of an existing master means the tool returned an old file or the copy went wrong.
  const known = new Map(manifest.assets.filter((r) => r.sha256).map((r) => [r.sha256, r.id]));
  if (fs.existsSync(P.masters)) for (const f of walk(P.masters)) if (f.endsWith('.png')) known.set(sha256(fs.readFileSync(f)), rel(P.masters, f));
  if (known.has(hash)) throw new ArtError(`${from} is byte-identical to an existing master (${known.get(hash)}). Not ingested: generate a new image.`);
  const dir = path.join(P.masters, row.game, row.category);
  let n = 1;
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) { const m = new RegExp(`^${id}-v(\\d+)\\.png$`).exec(f); if (m) n = Math.max(n, +m[1] + 1); }
  const file = `${row.game}/${row.category}/${id}-v${n}.png`;
  let out = bytes, convertedFrom;
  if (meta.format !== 'png') { out = await encodePng(await readImage(bytes)); convertedFrom = meta.format; }
  writeFileSafe(P, path.join(P.masters, ...file.split('/')), out);
  const recorded = readRecordedPrompt(P, id);
  const date = checkDate(named.date || today());
  row.file = file;
  row.sha256 = sha256(out);
  // A code row keeps its source: the image master is shown beside the baked one on the contact
  // sheet so the owner can choose; only the row's source is packed.
  if (row.source !== 'code') row.status = 'candidate';
  row.provenance = {
    date,
    tool: named.tool || 'codex built-in image tool',
    modelReported: named.model || 'not reported by the tool',
    prompt: recorded ? recorded.text : undefined,
    references: named.refs ? named.refs.split(',').filter(Boolean) : recorded ? recorded.anchors.map((a) => a.id) : [],
    alphaRoute: row.alphaRoute,
    humanEdits: named.edits || 'none',
    blockSha256: recorded ? recorded.blockSha256 : undefined,
    sourceFile: path.basename(path.dirname(from)) + '/' + path.basename(from),
    attempt: n,
    pixels: { w: meta.width, h: meta.height, alpha: !!meta.hasAlpha },
    c2pa: c2paInfo(bytes),
    convertedFrom,
  };
  writeFileSafe(P, P.manifest, serialiseManifest(manifest));
  const notes = [];
  if (!recorded) notes.push(`WARN no recorded prompt for ${id}: run "prompt id=${id}" before generating so provenance holds the exact prompt.`);
  if (!named.model) notes.push('WARN model= not given; recorded as "not reported by the tool".');
  if (row.source === 'code') notes.push(`NOTE ${id} is a code row: this image is a comparison candidate on the contact sheet; set source to "image" to ship it instead.`);
  const mp = (meta.width * meta.height) / 1e6;
  if (mp < 0.9 || mp > 2.5) notes.push(`NOTE ${meta.width}x${meta.height} (${mp.toFixed(2)} MP) is outside the 0.9 to 2.5 MP seen from Codex's built-in tool.`);
  return { file, sha256: row.sha256, version: n, pixels: row.provenance.pixels, c2pa: row.provenance.c2pa, notes };
}

export function status(ctx) {
  const { P, manifest } = ctx;
  const by = {};
  const missing = [], unbaked = [];
  for (const r of manifest.assets) {
    (by[`${r.game} ${r.status}`] ||= []).push(r.id);
    if (r.source === 'image' && r.file && !fs.existsSync(masterPath(P, r))) missing.push(`${r.id}: ${r.file}`);
    if (r.source === 'code' && r.module && !fs.existsSync(modulePath(P, r))) unbaked.push(`${r.id}: module ${r.module} not found`);
  }
  let last = null;
  if (fs.existsSync(P.report)) last = JSON.parse(fs.readFileSync(P.report, 'utf8'));
  return { by, missing, unbaked, last };
}
