// Prompts are assembled by code: the row's subject sentences, the fixed block for its view copied
// verbatim from the docs (prompt-blocks.json), the background route in force, and the anchors to
// attach with what each is for. For code rows the "prompt" is the module brief.
import fs from 'node:fs';
import path from 'node:path';
import { rowView } from './context.mjs';
import { sha256 } from './raster.mjs';
import { ArtError } from './args.mjs';
import { writeFileSafe } from './paths.mjs';

function blockFor(row, ctx) {
  const view = rowView(row, ctx.cfg);
  if (row.kind === 'tile' || view === 'tile') return { id: 'tile', lines: ctx.blocks.blocks.tile.lines, warn: null };
  if (row.kind === 'strip') return { id: 'strip', lines: ctx.blocks.blocks.strip.lines, warn: null };
  if (view === 'side') return { id: 'side', lines: ctx.blocks.blocks.side.lines, warn: null };
  if (view === 'top') return { id: 'top', lines: ctx.blocks.blocks.top.lines, warn: null };
  throw new ArtError(`${row.id}: no fixed block for view "${view}" (card art has its own brief in docs/openworld/ART.md).`);
}

export function anchorsFor(row, ctx) {
  const roles = ctx.blocks.anchorRoles;
  const out = [];
  for (const a of ctx.manifest.assets) {
    if (a.status !== 'approved' || !a.anchorFor || a.game !== row.game) continue;
    if (a.anchorFor.includes(row.category) || a.anchorFor.includes('*')) out.push({ id: a.id, role: 'style', file: a.file });
  }
  for (const ref of row.references || []) {
    const a = ctx.manifest.assets.find((x) => x.id === ref.id);
    if (!a || a.status !== 'approved') throw new ArtError(`${row.id}: reference ${ref.id} is not an approved row; only approved anchors may be attached.`);
    const have = out.find((o) => o.id === ref.id);
    if (have) have.role = ref.role; else out.push({ id: ref.id, role: ref.role, file: a.file });
  }
  return out.map((o) => ({ ...o, purpose: roles[o.role] || o.role }));
}

export function imagePrompt(row, ctx) {
  if (!row.subject) throw new ArtError(`${row.id}: the row has no "subject" (one to three plain sentences: what it is, materials and colours, what must be visible from this camera).`);
  const block = blockFor(row, ctx);
  // The row's key overrides magenta (pink and purple subjects collide with it); native alpha has no key.
  const route = ctx.cfg.prompt.backgroundRoute === 'magenta' && row.keyColour === 'green' ? 'green' : ctx.cfg.prompt.backgroundRoute;
  const background = ctx.blocks.backgrounds[route];
  if (!background) throw new ArtError(`prompt.backgroundRoute "${route}" has no text in prompt-blocks.json backgrounds.`);
  const joined = block.lines.join(' '), usesBg = joined.includes('[BACKGROUND]'); // tiles fill the frame
  const fixed = joined.replace('[BACKGROUND]', background);
  const text = `${row.subject.trim()}\n\n${fixed}`;
  const anchors = anchorsFor(row, ctx);
  const warnings = [];
  if (block.warn) warnings.push(block.warn);
  if (anchors.length > 5) warnings.push(`Codex's image tool takes at most 5 reference images; ${anchors.length} anchors apply. Attach the first 5 listed.`);
  if (!anchors.length) warnings.push('No approved anchors for this category yet. Only the A0 smoke test and the anchors themselves are generated without references.');
  return {
    id: row.id, text, block: block.id, blockSha256: sha256(Buffer.from(block.lines.join('\n'))),
    background: usesBg ? route : 'none (fills the frame)', transparentBackground: usesBg && route === 'transparent', anchors: anchors.slice(0, 5), warnings,
  };
}

export function recordPrompt(P, p) {
  writeFileSafe(P, path.join(P.prompts, `${p.id}.json`), JSON.stringify(p, null, 2) + '\n');
}

export function readRecordedPrompt(P, id) {
  const f = path.join(P.prompts, `${id}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
}

export function formatImagePrompt(p) {
  const lines = [];
  lines.push(`Prompt for ${p.id} (fixed block "${p.block}", background route "${p.background}")`);
  lines.push('');
  lines.push(p.text);
  lines.push('');
  lines.push(`Call the image tool once with transparent_background: ${p.transparentBackground}.`);
  if (p.anchors.length) {
    lines.push('Attach these approved anchors as referenced_image_paths (absolute paths under art-src/masters/), each for one job:');
    for (const a of p.anchors) lines.push(`  ${a.id} (${a.role}): ${a.purpose}${a.file ? `  [${a.file}]` : ''}`);
  }
  for (const w of p.warnings) lines.push(`WARN ${w}`);
  lines.push('');
  lines.push('Recorded for provenance; ingest picks it up. Copy the file the tool saves, then:');
  lines.push(`  node tools/art/run.mjs ingest id=${p.id} from=<saved file> model=<model the tool reports>`);
  return lines.join('\n');
}

// The brief an agent needs to write a code-made module.
export function moduleBrief(row, ctx) {
  const pal = ctx.blocks.palette;
  const m = row.sizeMetres;
  const dims = Object.entries(m).map(([k, v]) => `${k} ${v} m`).join(', ');
  return [
    `Module brief for ${row.id} (${row.game}, ${row.category}), source "code"`,
    '',
    `File: ${row.module || `src/${row.game}/models/${row.id}.js`}  Views to bake: ${(row.views || []).join(', ') || '(set views in the row)'}`,
    `Real size: ${dims}. The baked bounding box must match within ${ctx.cfg.limits.bakeBboxTolerance * 100}% per axis.`,
    `Triangle budget: ${row.triangleBudget ?? '(set triangleBudget in the row)'}. Module length: at most ${ctx.cfg.limits.moduleMaxLines} lines.`,
    '',
    'Contract:',
    '  export default function build(THREE, opts) { ... return object3D; }   opts = { seed } (use only this seed for variation)',
    '  optional: export function pose(object, name, t) { ... }   moves parts for a named pose at time t in [0, 1)',
    '  Units are metres. Origin on the ground (y = 0) at the centre of the object\'s footprint.',
    '  Axes: +Y up; the object\'s front points to +X; its right-hand side faces +Z.',
    '  Side view = camera on +Z looking toward -Z (front points right in the image).',
    '  Top view = camera above looking down, image up = +X (front up), image right = +Z. top@h rotates the model clockwise by h degrees seen from above.',
    '  Name the meshes (mesh.name) after their parts; every part must touch another part or the ground (floating parts fail).',
    '',
    'Materials: MeshBasicMaterial only (flat colour or vertexColors), or LineBasicMaterial. Textures only as CanvasTexture or DataTexture drawn in code.',
    'Forbidden (the scan fails the bake): three/webgpu, three/tsl, NodeMaterial or any node material, any *Light or LightProbe, lit materials',
    '  (MeshStandardMaterial, MeshPhysicalMaterial, MeshLambertMaterial, MeshPhongMaterial, MeshToonMaterial, MeshMatcapMaterial, MeshNormalMaterial),',
    '  ShaderMaterial and RawShaderMaterial, TextureLoader, ImageLoader, FileLoader, any *Loader, fetch, XMLHttpRequest, import() of URLs,',
    '  Math.random (use a seeded generator from opts.seed), Date, performance.now, timers, window or document other than document.createElement(\'canvas\').',
    'The art is unlit: no shading baked into colours beyond at most two tones per material; the game supplies light.',
    '',
    `Palette constants (${pal.note.split('.')[0]}):`,
    ...Object.entries(pal.colours).map(([k, v]) => `  ${k.padEnd(18)} ${v}`),
    '',
    `Bake: node tools/art/run.mjs bake id=${row.id}   (renders each view, checks size, triangles, floating parts, determinism)`,
  ].join('\n');
}
