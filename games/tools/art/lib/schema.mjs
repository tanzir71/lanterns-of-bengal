// zod schemas for the manifest (one file for both games) and helpers to read it and the config.
// Used by the tools only; the games read built frame maps, not the manifest.
import fs from 'node:fs';
import { z } from 'zod';
import { ArtError } from './args.mjs';

const metres = z.number().positive().max(200);

export const ViewSpec = z.string().regex(/^(side|top)(@-?\d+(\.\d+)?)?(#[a-z0-9-]+(@\d+(\.\d+)?)?)?$/,
  'view is side or top, optionally @<heading degrees> and #<pose>@<t>, e.g. top@45 or side#walk@0.25');

const Provenance = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tool: z.string().min(1),
  modelReported: z.string().min(1),
  prompt: z.string().optional(),
  references: z.array(z.string()).default([]),
  alphaRoute: z.enum(['native', 'chroma', 'external', 'rendered', 'auto']).optional(),
  humanEdits: z.string().default('none'),
  moduleSha256: z.string().regex(/^[0-9a-f]{64}$/).optional(),
  modelNamedByAgent: z.string().optional(),
  blockSha256: z.string().regex(/^[0-9a-f]{64}$/).optional(),
  sourceFile: z.string().optional(),
  attempt: z.number().int().positive().optional(),
  pixels: z.object({ w: z.number().int(), h: z.number().int(), alpha: z.boolean() }).strict().optional(),
  c2pa: z.object({ present: z.boolean(), generator: z.string().optional() }).strict().optional(),
  convertedFrom: z.string().optional(),
}).strict();

export const Row = z.object({
  id: z.string(),
  game: z.enum(['scroller', 'openworld']),
  category: z.string(),
  kind: z.enum(['sprite', 'tile', 'strip', 'parts']).default('sprite'),
  view: z.enum(['side', 'top', 'tile', 'front']).optional(),
  subject: z.string().optional(),
  file: z.string().regex(/^[a-z]+\/[a-z0-9-]+\/[a-z0-9-]+-v\d+\.png$/, 'file is <game>/<category>/<id>-v<n>.png').optional(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/).optional(),
  sizeMetres: z.object({ length: metres.optional(), width: metres.optional(), height: metres.optional() }).strict(),
  fit: z.enum(['length', 'width', 'height']).optional(),
  scale: z.number().int().positive().optional(),
  long: z.boolean().default(false),
  chapter: z.number().int().min(1).max(9).optional(),
  anchor: z.enum(['base', 'centre']),
  heading: z.string().optional(),
  layer: z.enum(['albedo', 'emissive', 'normal']).default('albedo'),
  tintable: z.boolean().default(false),
  symmetric: z.boolean().optional(),
  parts: z.array(z.string()).optional(),
  status: z.enum(['placeholder', 'candidate', 'approved', 'rejected']),
  source: z.enum(['image', 'code']).default('image'),
  module: z.string().optional(),
  views: z.array(ViewSpec).optional(),
  triangleBudget: z.number().int().positive().optional(),
  alphaRoute: z.enum(['auto', 'native', 'chroma', 'external']).default('auto'),
  keyColour: z.enum(['magenta', 'green']).optional(), // green for pink, purple or magenta subjects (edges research)
  merge: z.object({ gapPx: z.number().int().min(0).max(200), why: z.string().min(3) }).strict().optional(),
  references: z.array(z.object({ id: z.string(), role: z.enum(['style', 'palette', 'scale', 'model sheet', 'identity']) }).strict()).default([]),
  anchorFor: z.array(z.string()).optional(),
  harmonise: z.boolean().optional(),
  provenance: Provenance.optional(),
  codeProvenance: Provenance.optional(),
  notes: z.string().optional(),
}).strict();

export const Manifest = z.object({
  version: z.literal(1),
  assets: z.array(Row),
}).strict();

export function zodIssues(err) {
  return err.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`);
}

export function readManifest(file) {
  if (!fs.existsSync(file)) throw new ArtError(`No manifest at ${file}.`);
  let raw;
  try { raw = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new ArtError(`manifest.json is not valid JSON: ${e.message}`); }
  const r = Manifest.safeParse(raw);
  if (!r.success) throw new ArtError(`manifest.json does not match the schema:\n    ${zodIssues(r.error).join('\n    ')}`);
  return r.data;
}

// Stable output: rows sorted by id, keys in schema order, two-space JSON, trailing newline.
export function serialiseManifest(m) {
  const order = Object.keys(Row.shape);
  const rows = [...m.assets].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map((r) => {
    const o = {};
    for (const k of order) if (r[k] !== undefined) o[k] = r[k];
    return o;
  });
  return JSON.stringify({ version: 1, assets: rows }, null, 2) + '\n';
}

// Config leaves are { "v": value, "why": "one-line reason" }; this unwraps them and refuses a leaf
// without a reason, so every threshold carries its justification.
export function readConfig(file) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const reasons = {};
  const missing = [];
  const unwrap = (node, path) => {
    if (node && typeof node === 'object' && !Array.isArray(node)) {
      const keys = Object.keys(node);
      if (keys.includes('v')) {
        if (typeof node.why !== 'string' || node.why.length < 8) missing.push(path);
        reasons[path] = node.why;
        return node.v;
      }
      const out = {};
      for (const k of keys) out[k] = unwrap(node[k], path ? `${path}.${k}` : k);
      return out;
    }
    if (typeof node === 'string' && (path.endsWith('note') || path.startsWith('prefixes.') || path.includes('categories'))) return node;
    if (path !== 'version') missing.push(path);
    return node;
  };
  const cfg = unwrap(raw, '');
  if (missing.length) throw new ArtError(`art.config.json: these values have no {"v","why"} wrapper with a reason: ${missing.join(', ')}`);
  cfg._why = reasons;
  return cfg;
}
