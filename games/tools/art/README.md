# Art pipeline (`games/tools/art/`)

Turns generated images and code-made three.js models into checked, packed atlas pages for both games. Everything runs from `games/` with Node and the packages already in `package.json` (sharp, zod, three, playwright, fast-check). Nothing outside the repository is needed, except an optional background remover (see "External route").

    npm run art                                   # same as: node tools/art/run.mjs all
    node tools/art/run.mjs <command> [key=value ...]

Arguments are `key=value` pairs, never `--flags`, so npm and PowerShell pass them through unchanged. Every command exits non-zero on failure and prints, per failure: the asset id, the check, the measured value, the limit and what to do.

## Data and outputs

| Path | What | Committed |
|---|---|---|
| `art-src/manifest.json` | One row per asset, both games (schema in `lib/schema.mjs`) | yes |
| `art-src/art.config.json` | Every threshold and setting, each with a one-line reason (`{ "v": value, "why": "..." }`) | yes |
| `art-src/prompt-blocks.json` | The fixed prompt blocks, copied line for line from `docs/scroller/ART.md` and `docs/openworld/ART.md`; background texts; palette constants | yes |
| `art-src/masters/<game>/<category>/` | Masters: `<id>-v<n>.png` (ingested images), `<id>[-<view>]-code-<hash12>.png` plus `.json` (baked code models). Never overwritten | no (git-ignored) |
| `art-src/_review/` | Contact sheets `<game>-<category>-<date>.png` and edge sheets `...-edges.png` | yes |
| `src/<game>/assets/` | `atlas-<group>-<set>-<page>[-mip<L>].webp` and `atlas-<group>-<set>.json` | yes |
| `tmp/` | Run report `art-report.json`, recorded prompts, check proofs, encode cache, canary keys | no |

The tools write nowhere else. `root=<folder>` points every command at another copy of `art-src/`, `src/` and `tmp/` (tests and proofs only).

## Commands

| Command | Does |
|---|---|
| `all` | Validate the manifest; bake code rows (reusing masters whose module hash is unchanged); run every master through alpha, measurement, trim, scale, seamless repair and checks; duplicates and style outliers; pack, bleed, encode; write atlases, frame maps, contact and edge sheets and `tmp/art-report.json`. If any master named by the manifest is missing on this machine it validates only and rebuilds nothing (the committed atlases stay). `build=release` packs approved rows only; development packs approved and candidate. A row with any failed check is never packed: the game keeps its placeholder and `validate` fails on the missing frame, so failing art cannot reach a commit that passed verify. `date=YYYY-MM-DD` names the sheets; `canaries=off` drops the seeded canary cells. |
| `validate` | Manifest and committed atlases only (page sizes, hashes, every approved or candidate row has a frame). Fast; for `npm run verify`. A candidate that failed its checks has no frame, so this fails until it is fixed, set back to placeholder or rejected. |
| `status` | Ids by game and status, missing masters, missing modules, and the last run's failures. |
| `prompt id=<id>` | Image rows: the exact prompt (subject, then the fixed block with the background text), references to attach, and the ingest line; recorded in `tmp/art-prompts/<id>.json`. Code rows: the module brief (contract, axes, forbidden APIs, size, triangle budget, palette). |
| `ingest id=<id> from=<file> model=<as reported> [tool=... refs=a,b edits=...]` | Checks the file exists, decodes and is not already a master; copies it byte for byte to `<id>-v<n+1>.png` (non-PNG is converted); writes sha256 and provenance (prompt from `tmp/art-prompts/`, size, alpha channel, C2PA presence). The row must exist first. |
| `bake id=<id>\|all [force=1 browser=<path>]` | Renders code rows in headless Chromium. `force=1` re-renders and refuses if the bytes differ from the existing master (determinism across runs). |
| `check id=<id>` or `check from=<file> view=side\|top\|tile [size=<m>x<m> kind=sprite\|strip\|tile route=...]` | One asset through every check with a readable report and a proof image in `tmp/check-*.png` (cut-out on grey, night blue, white, plus alpha). Code rows bake first. |
| `split from=<sheet> out=<dir> [merge=<px> min=<fraction> solid=<alpha> route=...]` | Splits a multi-object sheet by connected shapes on the keyed alpha (never by rectangles) into numbered crops plus `<sheet>.split.json`. For legacy sheets and the A0 parts spike. |
| `smoke [dir=<folder>]` | The A0 smoke test on `art-src/masters/_smoke/smoke-1..5-*.png` and its verdict (native alpha, chroma key or background removal). |
| `selftest` | 59 assertions on synthetic images and units; must all hold before relying on a change to the tools. |

## Order of use (for an agent)

Once per project, at A0:
1. Generate the five smoke images (`docs/ART_BIBLE.md` section 3), save them as `art-src/masters/_smoke/smoke-1-...png` to `smoke-5-...png`, run `smoke`. Set `prompt.backgroundRoute` in `art.config.json` to what the verdict says (`transparent` or `magenta`). Until then it is `magenta`.

Per image asset:
1. Add the row as `placeholder` (id, game, category, kind, sizeMetres, anchor, subject; `source: "image"`). Pink, purple or magenta subjects: `"keyColour": "green"`.
2. `prompt id=<id>`. Call the image tool once with exactly that text and the listed references.
3. The tool can report success without saving: find the file, then `ingest id=<id> from=<file> model=<model the tool reports>`.
4. `check id=<id>`. On failure follow the printed fix; usually regenerate with one change (at most three retries, then leave it as `candidate` with a note).
5. Set `status` to `candidate`, run `npm run art`, look at the contact sheet and edge sheet, ship the sheet for the owner.
6. The owner approves by id: set `approved` (or `rejected`). Release builds pack approved rows only.

Per code-made asset:
1. Row with `source: "code"`, `module: "src/<game>/models/<name>.mjs"`, `views` (for example `["side"]` or `["top", "top@90"]`), `triangleBudget`, sizeMetres.
2. `prompt id=<id>` prints the brief. Write the module to it.
3. `bake id=<id>`, then `check id=<id>`, then `npm run art`. Record `codeProvenance` (module sha256, model named by the agent) once accepted; later edits to the module fail until it is updated.
4. A row may have both a module and an image master: both are processed and shown side by side on the contact sheet; `source` decides which one is packed.

Never: edit a master by hand without recording `humanEdits`; overwrite a master (the tools refuse); relax a threshold to pass an asset (change `art.config.json` only with a measured reason, then run `selftest`).

## Alpha routes

`alphaRoute` in the row, or `auto`: native if the border alpha median is at most 8 and at least 5% of pixels are not opaque; otherwise chroma if the backdrop plate is flat enough; otherwise external.

- native: alpha below 12 snaps to 0, 247 and above to 255. A matte is fitted from edge colours; if it is near white (matted on white) or near black (premultiplied file) the edges are unmixed, kept only if the edge-to-interior colour distance halves. Reported as a warning.
- chroma: a per-pixel backdrop plate (32 px cell medians), a colour-difference matte for saturated keys (magenta or green, estimated from the image) or a distance matte for grey backdrops; trimap from the border plus enclosed pockets that are clean backdrop; soft alpha only within 2 px of the edge; unmixing, colour decontamination and despill on the edge band; a soft generator shadow on the key is removed and reported.
- rendered: baked code models (exact coverage alpha from 4x4 supersampling, premultiplied read-back).
- external: runs `alpha.external.command` (empty by default). Only BiRefNet (`birefnet-*`), BEN2 base and the anime segmentation model (`isnet-anime`) are accepted; BRIA (`bria-rmbg`, RMBG-1.4, RMBG-2.0) and unnamed models are refused because their weights need a paid licence for commercial use. Example once the owner installs rembg (Python 3.11 to 3.13): `["rembg", "i", "-m", "birefnet-general", "{in}", "{out}"]`.

## Checks: what they mean and what to do

Failures stop the run (exit 1); warnings print and do not. Limits are in `art.config.json`.

| Check | Measures | When it fails |
|---|---|---|
| naming, naming: prefix, prefix agrees with category, side-view ids carry sv | Id grammar from `docs/ART_BIBLE.md` section 4 | Rename the row (and the master). |
| manifest: unique id, real size, file and provenance, file path, module path, code row fields, chapter, every file has a row, no duplicates | Row completeness; every master owned by a row; dHash or byte duplicates across rows | Complete the row; remove stray files from `masters/`; regenerate one of two duplicates. |
| alpha: a route that works | No route could produce alpha (opaque, no flat backdrop, external not installed) | Regenerate on a flat key, or install the external remover. |
| alpha: usable backdrop | Plate range and share of key-like border | Regenerate on a flat key (no gradient, scene, checkerboard or ground). |
| alpha: subject colours clear of the key | Silhouette or interior share in key-colliding colours | Set `keyColour` to the other key and regenerate. Interior-only collision is a warning. |
| alpha: no haze | Semi-transparent pixels far from the body | Regenerate without glow or mist. |
| alpha: opaque interior | Partial alpha deeper than 3 px inside | Regenerate fully opaque. The decal and backdrop categories skip it. |
| alpha: partial-alpha band | Partial pixels per perimeter pixel (fail above 4, warn above 2, warn below 0.5 for 1-bit edges) | Regenerate without glow or soft shadow; for low values check the route. |
| alpha: no baked glow | Partial pixels much lighter than the body (Oklab L) | Regenerate with no glow. |
| alpha: no key-colour residue, no key-hue spill, no light halo | Edge pixels near the key, carrying the key hue, or lighter than inside | Regenerate; check the key estimate in the report. |
| alpha: no painted cast shadow | Darkened key inside the object (chroma) or dark translucent pixels away from the body (native) | Regenerate with no cast shadow. |
| alpha: generator shadow removed, edge matte repaired (warnings) | An explicit repair happened | Look at the edge sheet. |
| framing: not touching the frame, margin (warning) | Visible pixels on the border; thin margins | Regenerate with a clear margin. |
| framing: one object only | Second object, or a detached piece beyond the merge gap | One object per image; a piece that belongs (a flame, a wheel) gets `merge: { gapPx, why }`. |
| framing: base on the ground line | Tilt of the supporting edge under the centre of mass (side view) | Three-quarter view or tilted drawing: regenerate as a strict side elevation. |
| framing: nothing below the foot-line, no painted ground patch | Soft pixels below the base; a wide solid band at the base that is dark or a different hue | Regenerate with no ground and no shadow. |
| framing: centre of mass near the centre | Top down: offset of the centre of mass from the bounds centre | Regenerate centred and whole. |
| projection: nose up, straight down (rows with `symmetric: true`) | Principal axis angle; mirror IoU | Regenerate looking straight down with the front up. |
| framing: straight cut (warning) | A long straight solid bounds edge | Check the object is not cropped. |
| marks: no corner star | A star-like blob in a corner | Regenerate; never paint over it. |
| dimensions: aspect matches the manifest | Trimmed aspect against sizeMetres (fail above 20%, warn above 10%) | Check sizeMetres; otherwise regenerate. Never stretch. |
| dimensions: real size times scale, equal x and y scale | Scaled size within 2 px; one scale factor | Internal error: report it. |
| dimensions: enlarged (warning) | The master is smaller than the density needs | It will look soft; regenerate larger or accept. |
| tiles and strips: seam, even lighting | Seam ratio after repair and lighting drift (a fitted brightness plane, Oklab L). Swatches already under the warning ratio are left alone; otherwise a min-error cut and a cross-fade are both tried and the lower seam that adds no drift is kept | Regenerate a more uniform swatch with flat light. The value shows the drift as delivered. |
| style: ... like the approved category | Modified z-score of simple style features; warns until 8 approved assets exist | Compare on the contact sheet. |
| harmonise: gentle | Only when `harmonise.enabled`: p95 colour change | Regenerate instead of correcting more. |
| bake: module present, forbidden API, module runs, unlit materials only, no lights, textures drawn in code, triangle budget, finite geometry, no zero-area triangles, no floating parts, required parts present, standing on the ground, length/height/width matches the manifest, nothing clipped by the frame, premultiplied read-back, deterministic, same bytes as the earlier bake, module matches its provenance | Static scan and runtime inspection of code models | Fix the module as the message says (see the brief from `prompt`). |
| pages: fit, size, count within budget, no sampling bleed, file present, hash matches frame map, every packed row has a frame | Packing and committed pages | Mark very long assets `long` or split them; rerun `all` if pages are stale. |
| encode: round trip | No WebP candidate kept alpha exact, PSNR at least 36 dB and partial-alpha composite p99 at most 12 | Inspect the page; report it. |

Repairs are explicit and reported in `tmp/art-report.json` and on the check proof: specks removed (counted), generator shadow removal, matte unmixing, despill and decontamination counts, seam repair method and before/after ratio, harmonise change.

## Scaling, packing and encoding

- Density: scroller 160 texels per metre (sets 2x and 1x at half), open world 64 (32 for rows marked `long`). One scale factor from the manifest metres; resampled once with lanczos2 on premultiplied pixels; baked masters use their exact density ratio.
- Pages: in-house MaxRects packer, power-of-two pages up to 2048. Scroller: 2 texels of transparent padding per side, no mipmaps, pages per chapter (`ch<n>`). Open world: 4 texels padding, frames aligned to 4, a custom mip chain to level 2 built per sprite (2x2 premultiplied box), so no level mixes neighbours. Tiles and strips get wrapped 1-texel extrusion inside the padding. Edge colour is bled into transparent texels last, on each finished page and level.
- Sampling bleed test (per page and level): every frame sampled bilinearly on its page must match the same frame alone within 1/255 (tiles and strips alone: wrapped on their repeat axis, clamped on the other).
- Encoding: lossless WebP (exact) and a lossy ladder (q85, q90, q95, `exact`, `alphaQuality 100`, `effort 6`, preset `drawing`); the smallest file passing the round-trip gates wins. Results are cached in `tmp/art-encode-cache.json` by page hash and settings.
- Frame map: `meta` (game, group, texelsPerMetre, encodings, mipLevels, padding, pages with sha256 and mips) and `frames[id]` with `frame`, `sourceSize`, `spriteSourceSize`, `pivot` (source coordinates), `pivotInFrame`, `kind`, `wrap`, `texelsPerMetre`, `sizeMetres`, `source`, `status`.

## Runtime contract (verified in headless Chromium, three r187)

Pages store straight alpha with sRGB-encoded colour. Load them premultiplied and undecoded, and let the shader decode:

```js
// Pass all three keys: ImageBitmapLoader.setOptions replaces the whole options object.
const bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'premultiply', imageOrientation: 'flipY', colorSpaceConversion: 'none' });
const tex = new THREE.Texture(bitmap);
tex.flipY = false;                      // flipped at decode
tex.colorSpace = THREE.NoColorSpace;    // the GPU must not decode premultiplied values
tex.generateMipmaps = false;            // scroller; set before the first upload
tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
tex.needsUpdate = true;
// Open world: tex.mipmaps = [level0, mip1, mip2] (bitmaps loaded the same way),
// tex.generateMipmaps = false before the first upload, tex.minFilter = THREE.LinearMipmapLinearFilter.

const fragmentShader = `uniform sampler2D map; uniform vec3 light; varying vec2 vUv;
void main() { vec4 t = texture2D(map, vUv); vec3 c = t.a > 0.0 ? t.rgb / t.a : vec3(0.0);
  vec3 lin = sRGBTransferEOTF(vec4(c, 1.0)).rgb * light;
  gl_FragColor = vec4(linearToOutputTexel(vec4(lin, 1.0)).rgb * t.a, t.a); }`;
new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, premultipliedAlpha: true, depthWrite: false });
```

Measured against a CPU reference (proof page, 0.5x to 2x, night and white grounds): maximum difference 2 levels, no fringe pixels; with magenta written under every transparent texel the image does not change. Stock `MeshBasicMaterial` with `SRGBColorSpace` gives up to 70 levels of difference and bright fringes; adding `premultiplyAlpha` to it gives dark fringes. Do not use node or TSL materials for sprites.

## Code-made models

`export default function build(THREE, opts)` returns an Object3D in metres, origin on the ground at the footprint centre, front +X, up +Y. Optional `export function pose(object, name, t)` for `#pose@t` views. MeshBasicMaterial or LineBasicMaterial only, textures only as CanvasTexture or DataTexture, no lights, loaders, network, clocks or `Math.random` (use `opts.seed`). The bake renders an orthographic view at the game's density, 4x4 supersampled, checks the model (list above) and writes the master and a sidecar with pivot and density. Test fixtures live in `tools/art/test/fixtures/`; the module path rule accepts that folder so test manifests can use them, and game rows should not.

## Windows and portability

- Pure ESM with `node:path` and `node:fs`; no shell commands. The external remover is started with `execFile` (no shell), its arguments from the config array.
- Bake needs a Chromium for Playwright: `npx playwright install chromium` once, or pass `browser=<path to chrome.exe>`; the launcher also tries the installed Chrome channel.
- PowerShell: quote values with spaces, for example `from="C:\Users\me\Pictures\img 1.png"`.
- Determinism: the same inputs give byte-identical masters, pages, frame maps and sheets across runs (checked in the proof run). Old baked masters (an earlier module hash) are left in place; delete them by hand if wanted.
