# Art pipeline build and test results (15 December 2026)

The build log behind `Bengal asset pipeline hardening.md`. Three changes were made after it was written and are described in that report: failing rows are never packed (and `validate` then fails), the strip prompt block moved into `docs/scroller/ART.md`, and legacy reference crops go to `art-src/masters/_refs/legacy`. Later still, the art pipeline, its config and its prompt blocks were pinned by the pre-push hook.

What was built in `games/tools/art/` and `games/art-src/`, what was run, and what the runs measured. Everything below ran on Linux, Node 22, sharp 0.35.6, three 0.187.0, Playwright 1.66 with Chrome for Testing 158.0.8127.107 (headless shell build 1243; the build Playwright 1.66 expects, 1259, was not installed, so bakes used `browser=` or the installed Chrome channel). Not run on Windows or Node 24.

## 1. Files

Only new files under `games/tools/art/` and `games/art-src/`. No existing file under `games/` changed (checked byte for byte against the original tree: `.gitignore`, `README.md`, `package.json`, `package-lock.json`, `preview-notes.json`, `site.config.json`, six `tools/*.mjs`). No new dependencies. `games/` holds no masters, atlases, sheets or tmp output: the manifest is empty (`{"version":1,"assets":[]}`).

| File | Lines |
|---|---|
| art-src/art.config.json (157 values, each `{ "v", "why" }` on one line) | 219 |
| art-src/manifest.json | 4 |
| art-src/prompt-blocks.json | 91 |
| tools/art/README.md | 149 |
| tools/art/run.mjs | 50 |
| lib/alpha.mjs (route detection, native snap and matte repair, external hook) | 122 |
| lib/args.mjs | 59 |
| lib/atlas.mjs (pages, mip levels, bleed test, bleed, encode, frame maps) | 133 |
| lib/bake.mjs (server, browser launch, bake checks) | 162 |
| lib/bakepage.mjs (page script: build, inspect, render) | 113 |
| lib/bleed.mjs | 60 |
| lib/build.mjs (`all`, `validate`) | 141 |
| lib/check.mjs | 54 |
| lib/checks.mjs (measurements to failures and warnings) | 78 |
| lib/chroma.mjs (plate keyer) | 175 |
| lib/commands.mjs | 60 |
| lib/components.mjs | 71 |
| lib/contact.mjs (contact and edge sheets, check proofs) | 158 |
| lib/context.mjs (paths per row, manifest rules) | 119 |
| lib/draw.mjs | 79 |
| lib/encode.mjs | 69 |
| lib/fixtures.mjs (synthetic image fixtures) | 123 |
| lib/grid.mjs | 105 |
| lib/harmonise.mjs | 41 |
| lib/ingest.mjs (ingest, C2PA, status) | 96 |
| lib/measure.mjs | 258 |
| lib/modscan.mjs | 56 |
| lib/oklab.mjs | 36 |
| lib/pack.mjs (MaxRects, levels, halving) | 110 |
| lib/paths.mjs | 75 |
| lib/plate.mjs (backdrop plate) | 114 |
| lib/process.mjs | 129 |
| lib/prompt.mjs | 117 |
| lib/quality.mjs | 205 |
| lib/raster.mjs | 172 |
| lib/report.mjs | 38 |
| lib/sampletest.mjs | 46 |
| lib/scale.mjs | 77 |
| lib/schema.mjs | 121 |
| lib/seamless.mjs | 133 |
| lib/selftest.mjs, selftest-images.mjs, selftest-other.mjs | 35, 139, 127 |
| lib/smoke.mjs | 80 |
| lib/split.mjs | 89 |
| test/fixtures/_kit.mjs, rickshaw.mjs, tin-house.mjs, banana-plant.mjs | 41, 47, 25, 34 |

Code total 4,372 lines; largest file 258.

Proof material (outside the repository, in the handover author's workspace; the three comparison images were sent to the owner): `proof/` (figures, JSON results, scripts `proof/scripts/legacy_compare.mjs` and `runtime_proof.mjs`, runtime page `proof/runtime/index.html`, and two data roots used with `root=`: `proof/work` (main proof) and `proof/poses` (pose frames, headings, a strip and a tile)).

## 2. Commands exercised

All eleven commands ran: `all` (main proof root, many times; test root), `validate`, `status`, `prompt` (image, tile, strip, code rows; green-key row), `ingest` (legacy crops earlier; strip and tile swatches through the real command), `bake` (single row, `all`, `force=1`, with and without `browser=`), `check id=` (image row and code rows, which now bake first) and `check from=`, `split` (7 legacy sheets), `smoke` (synthetic set), `selftest`, `help`.

## 3. Selftest: 59 of 59 hold (about 17 s)

Each case feeds good input that must pass and bad input that must fail, with the measured value printed.

- Chroma: clean rickshaw on magenta passes every check; key estimated from the image (255,0,255); 24 enclosed window and spoke pockets cleared; soft edges (partial/perimeter 0.73), residue 0, spill 0.0019; base level, 2.4 m to 384 texels. Mild gradient backdrop (plate range 27) keys and passes; strong gradient (range 97) and painted scene refused. Soft cast shadow on magenta removed (6,156 px) and reported; the same shadow in native alpha fails four checks. Key spill on the edge (92,977 tinted px) unmixed and despilled to 0.00063, passes. Near-key interior colours (fuchsia, deep pink) stay opaque and warn collision (core 7.2%); the same subject on a green key keys with no collision (core 0.035%) and passes.
- Native: clean passes (translucent interior 0.057%); haze fails (1.30, partial 25.9); painted glow fails (glow 0.085); white matte found (255,255,255) and unmixed (edge distance 107 to 0.87); see-through interior fails.
- Framing and dimensions: touching the frame (95 px), two objects, painted ground patch (overhang 0.26), tilted base (2.66 degrees), wrong aspect (0.63) all fail; 7 specks removed and counted; aspect within tolerance (−1.6%) passes; non-uniform scaling caught; top-down centred and symmetric passes; off-centre (−0.28) fails; corner star found on a transparent and on an opaque dark sheet, none on a clean sheet; key-coloured rim fails residue or spill.
- Tiles and strips: visible seam repaired (41.7 to 0.92); seamless strip left as is (0.75); lighting ramp fails (drift 0.073); tile repaired on both axes to 128 px (6.5 to 1.06).
- Module scan: clean passes; `three/webgpu`, lit material, light, loader, `Math.random`, `Date`, `fetch`, NodeMaterial and `window` each fail; words in comments and strings do not.
- Packer: 60 random property-based sets (fast-check) inside the page, padded, aligned, deterministic. Sampling bleed test: no gutter 128 levels, configured 4-texel gutter at level 2: 0. Encode: chosen setting keeps alpha exact and passes. Duplicates: shifted copy 0 bits, different object 68 bits. Painted checkerboard detected.
- Manifest rules (missing sv, prefix and category clash, missing provenance, bad id); ingest (missing file loud, copy versioned, byte-identical repeat refused); external hook (not installed, BRIA and unnamed models refused); prompt blocks equal the docs' blocks line for line (ran with `docs/scroller/ART.md` and `docs/openworld/ART.md` copied beside `games/`; skipped when the docs are absent); every config value has a reason (157).

## 4. Real images

Legacy sheets (read only): the prototype's `assets/*.png`.

C2PA: all seven sheets carry a `caBX` chunk with claim generator "Google C2PA Media Services 1P ICA G30" (read by the ingest chunk walker).

Split by shape (`split`, distance-mode keying against the dark backdrop):

| Sheet | Backdrop | Plate range | Objects | Fragments rejected |
|---|---|---|---|---|
| boat | 28,31,38 | 12 | 14 | 421 (707 px) |
| ghost | 32,32,38 | 12 | 46 (panels count as objects) | 6 |
| hero | 58,65,73 | 6 | 39 | 18 |
| items | 20,27,33 | 10 | 16 | 92 |
| river-world | 9,16,29 | 6 | 45 | 2 |
| transport-props | 28,30,36 | 11 | 48 | 81 |
| village-props | 19,26,34 | 29 (border 94.2% key-like) | 25 | 107 (1,857 px) |

Old cutter (re-implemented: typed rectangle plus border flood fill with tolerance) against the new pipeline, same scale, on night blue and mid-grey (`proof/legacy-*.png`, `proof/legacy-compare.json`). There is no ground truth: the old cut's kept share is measured against the new mask.

| Object | Old | New |
|---|---|---|
| Bus | 98,263 px, kept 53% of the new mask, 229 fragments, 18.6% of its pixels from other objects, 1-bit edge | 149,294 px, 11 shapes merged, 6,073 soft edge px; keeps the painted headlight beam and ground shadow (they are painted into the sheet) |
| CNG | kept 43%, 128 fragments, 1.6% foreign | 109,603 px, 24 shapes, 4,892 soft px |
| Open boat | kept 99%, 129 fragments, 24,101 backdrop-coloured px inside | worse: the dark lower hull is as dark as the backdrop and is keyed away (44,404 px against 62,886) |
| Hero idle | 9,956 px | the three poses are joined by painted opaque glow and stay one shape: not separable by any shape rule |
| Ghost frame | 207 fragments, kept 76% | grey on grey: 71 shapes merged after a two-stage split (panel, then figure); both poor |

Five legacy crops and the legacy rickshaw crop went through the whole pipeline as image masters (scale 48 texels per metre because the crops are small), beside the code fixtures. Every failure is real and on legacy art: three-quarter projection caught by the base-tilt check (thatch house 17.2 degrees, tin house −15.5, rickshaw 14.6); see-through interiors from the old sheets (bamboo 0.18%, banana 0.39%, rickshaw 0.44% against 0.1%); the palm's painted ground disc (overhang 0.55); the rickshaw crop's proportions against 2.4 by 1.9 m (−22.7%). Missed: the bamboo's dark painted ground ellipse (overhang −0.9%, because the clump is as wide as the disc) and the banana's small dark ground shadow. Warnings: thin margins (crops cut with 4 px).

## 5. Code-made fixtures

Three modules in `tools/art/test/fixtures/` (rickshaw, tin house, banana plant), MeshBasicMaterial with a back-face outline shell. The bake checks caught real modelling errors while they were written (wheels below the ground, a floating hood band, outline shells below the ground, degenerate leaf triangles, heights off by more than 5%, an open-ended cylinder invisible from the side).

| Fixture | Views | Size (texels) | Triangles / meshes | Deterministic |
|---|---|---|---|---|
| veh-sv-rickshaw | side | 391x308 | 2,280 / 53 | yes |
| veh-rickshaw | top (and top@45, top@90 in the test root) | 78x162, 143x143, 162x78 | 2,280 / 53 | yes |
| prop-sv-tin-house | side | 818x553 | 410 / 36 | yes |
| prop-sv-banana-plant | side | 419x496 | 512 / 14 | yes |

All pass every image check (tin house warns "straight cut", as boxy objects do). Pose frames: four `side#roll@t` frames of the rickshaw share one 392x308 canvas and pivot (194,303); spokes turn through one period. Headings rotate clockwise seen from above as the brief says. Required named parts: a missing `engine` fails; named groups (a wheel) count. Look, honestly: these are crude test models. The rickshaw hood reads as a half disc from the side, there is no rider, and the banana plant is one stem with three leaf blades; they prove the bake path, not a style.

Strip and tile through the real commands (`prompt`, `ingest`, `all` in `proof/poses`): a 1200x400 synthetic ground strip (seam 65.6 to 1.02 by cross-fade, drift 0.013 to 0.005) and a 512x512 tin swatch (already seamless at 0.96, left untouched, 128x128 at 64 texels per metre). Both packed with wrapped extrusion; bleed test 0 on every page and level.

Determinism: two fresh runs of `all` with `force=1` (re-bake, encode cache deleted) gave byte-identical masters, pages, frame maps and contact sheets: 39 files in the main root and 32 in the test root. A bake through the installed Chrome channel matched the headless-shell bake byte for byte (same Chrome version, so this says nothing about other versions or GPUs).

## 6. Encoding (exact settings and numbers)

Candidates: `webp({ lossless: true, exact: true, effort: 6 })` and the lossy ladder `webp({ quality: 85 | 90 | 95, alphaQuality: 100, exact: true, effort: 6, preset: 'drawing' })`. Each is decoded and gated: no alpha value changed, alpha-weighted PSNR at least 36 dB, edge composites over black and white at p99 at most 12 levels. The smallest passing file wins.

| Page | Chosen | Bytes | Lossy q85 (bytes, PSNR, edge p99) |
|---|---|---|---|
| scroller ch1 2x, 2048x1024 (legacy painted crops plus code art) | lossy q85 | 103,114 | passes: 38.1 dB, 9.6; lossless would be 315,802 |
| scroller ch1 1x, 1024x512 | lossless | 126,142 | fails: 37.5 dB, 16.5 (q95: 15.2) |
| open world 128x256 plus mips | lossless | 1,108 / 1,082 / 912 | fails: p99 25.5 / 16.8 / 27.2 |

Finding fixed in this pass: the edge gate first measured every pixel within 2 px of transparency, which includes opaque outline pixels; 4:2:0 chroma on dark outlines then gave p99 17 to 19 at every quality up to q100 (smartSubsample did not help), so every page went lossless. The research calibrated the 12-level limit on partial-alpha pixels (E6). Measured the same way, the 2x page gives 9.6 at q85, 7.6 at q90, 5.7 at q95, matching the research's 10.4 / 8.0 / 6.0. The gate now uses partial-alpha pixels. Half-resolution pages with dense outlines still fail lossy; they ship lossless.

## 7. Runtime sampling (headless Chromium, three r187, WebGL 2)

Page: the final scroller 2x page (decoded from its WebP), six frames (two code-made, four legacy) at 0.5x, 1x, 1.37x and 2x with fractional positions, on night blue and white, compared with a CPU reference (bilinear on premultiplied 8-bit texels, ONE / ONE_MINUS_SRC_ALPHA). Results in `proof/runtime-results.json`, figure `proof/runtime-sampling.png`.

| Configuration | Max difference | p99.9 | Pixels over 3 | Dark / bright fringe px (night) |
|---|---|---|---|---|
| Recommended (below) | 2 | 1.9 | 0 | 0 / 0 |
| Stock: `Texture` from `<img>`, `SRGBColorSpace`, MeshBasicMaterial | 69.3 | 27.2 | 94,325 | 18 / 14,311 |
| Stock plus `premultiplyAlpha` and `premultipliedAlpha` | 39.7 | 33.4 | 214,185 | 47,071 / 4,630 |
| Premultiplied bitmap uploaded as `SRGBColorSpace` | 33.3 | 20.2 | 113,304 | 12,156 / 4,699 |

Trap test (magenta written under every transparent texel): recommended changes 0 pixels; stock straight changes 110,890 with a magenta tint up to 98. Isolation (alternate frames removed from the page): 0 changed. Open-world custom mip chain (3 levels, `LinearMipmapLinearFilter`): trap and normal pages render identically. No page errors.

The contract that passed: `createImageBitmap(blob, { premultiplyAlpha: 'premultiply', imageOrientation: 'flipY', colorSpaceConversion: 'none' })`; `texture.colorSpace = NoColorSpace`, `flipY = false`, `generateMipmaps = false` (open world: `mipmaps = [l0, l1, l2]` before the first upload, `LinearMipmapLinearFilter`), linear filters; a ShaderMaterial that un-premultiplies, applies `sRGBTransferEOTF`, multiplies by light, applies `linearToOutputTexel` and re-premultiplies, with `transparent: true, premultipliedAlpha: true, depthWrite: false`. Code in the README.

## 8. Thresholds and how they were calibrated

All 157 values live in `art-src/art.config.json` with a reason each. The ones set or moved by measurement:

| Value | Setting | Evidence |
|---|---|---|
| alpha.chroma.distanceNoiseRmsMul | 6 | Dark legacy sheets (noise 1.2 to 1.3): 4 left 3,347 backdrop specks on the boat sheet, 8 ate the hull; 6 leaves transport-props at 81 fragments |
| limits.translucentInterior | 0.1% | Research start 0.05%; clean synthetic spoked wheel measures 0.057% (sub-pixel pockets where spokes converge) |
| limits.comOffset | 20% | Code-made rickshaw, top down, measures 17% (front-light vehicle) |
| ground patch | overhang > 12%, bottom fill ≥ 90%, and band darker than Oklab L 0.3 or hue more than 40 degrees off | Palm disc 0.55 caught; the banana fixture's flared stem (overhang 0.36, L 0.53, hue difference 13 degrees) not flagged |
| limits.partialRatio | warn 2, fail 4, low warn 0.5 | Clean synthetic 0.73; legacy crops 1.26 to 1.61; code renders 0.41 to 0.93 (code rows skip the low warning) |
| limits.tiltDeg | 1.5 degrees on a support at least 15% wide | Legacy three-quarter views 14.6 to 17.2; clean art 0 to 0.56 |
| limits.keyCollisionEdge / Core | 2% / 0.5% | Near-key fixture core 7.2% warns; same subject on green 0.035% |
| encode.limits.edgeCompositeP99 | 12, on partial-alpha pixels | See section 6 |
| alpha.native.snapLow / snapHigh | 11 / 247 | Research (dust below 12; Codex opaque at 252 to 254) |
| alpha.native matte repair | kept only if edge-to-interior distance halves | White-matte fixture 107 to 0.87 |
| limits.seamRatio / Warn | 1.6 / 1.3 | Research; fixtures 41.7, 65.6 and 6.5 repaired to 0.92, 1.02, 1.06 |
| pack.bleedTestMax | 1/255 | No gutter gives 128; configured gutters give 0 |
| E5 keyer benchmark | (not a threshold) | Plate keyer on the research's E5 ground truth: alpha MAE 0.0015, edge MAE 0.028, fringe p50 black 2.8 / white 9.0 (research K2: 0.0014 / 0.026). The E5 image also trips the key-collision gate (edge 13%), as it should |

## 9. Research findings applied and not applied

Applied
- Codex facts: ingest checks the file exists, decodes and is not an existing master (silent save failures); C2PA presence and claim generator recorded; the model is recorded as reported, never assumed; sizes outside 0.9 to 2.5 MP noted; background route magenta until the smoke test; snap 252 to 254 up and dust down; no backdrop text in a transparent request; at most 5 references.
- Consistency and QA: fixed block hash (`blockSha256`) in provenance; only approved anchors as references, with roles; one scale factor; aspect warn 10% / fail 20%; foot-line skirt; straight-cut warning; components with merge gap; enclosed pockets checked against the key; partial-alpha band; glow lightness; key-hue spill; corner marks; dHash-128 duplicates at 2 bits; style-feature outliers (Oklab L and C, outline darkness, Laplacian variance) by modified z, warning until 8 approved; ground patch hue rule; nose-up and mirror symmetry for symmetric top-down rows; Oklab harmonise limits (off until anchors exist); seam ratio and drift plane; min-error cut and cross-fade; 3x3 tile and 4-strip views; line-up sheet on one baseline at true relative size; edge sheet at 2x on near-black and near-white; failing cells first; reply grammar; canaries about 1 in 20 with the key in `tmp/`.
- Astra: fixed orthographic world-units-per-texel framing (never auto-fit); static scan; NaN and zero-area triangles; triangle budget; bounding box within 5%; standing on the ground; required named parts; floating parts; determinism (two fresh loads, and across runs with `force=1`); 4x4 supersampling with premultiplied read-back; albedo only; pivot and density in the frame map; animation frames from `pose(object, name, t)` sharing a union box; headings for top-down bakes.
- Rig: split by connected shapes, never rectangles; 4-texel inner pad for parts.
- Edges: plate keyer (K2 design) with trimap, unmixing, decontamination and despill; per-asset key (`keyColour: "green"` for pink subjects); no difference matting; external route allow-list (BiRefNet, BEN2, isnet-anime) refusing BRIA; bleed last, on finished pages and levels; WebP `exact` ladder gated by G9; in-house packer instead of free-tex-packer-core; per-game gutters (scroller 2, open world 4 aligned 4) and the custom mip chain to level 2; G10 sampling test; the runtime contract, verified; the ImageBitmapLoader `setOptions` pitfall documented.

Not applied, with the reason
- Vision-model checklist, CLIP, DINO, CSD: need a model or new dependencies; the agent can still look, but the script decides.
- Text and signature heuristic: not built; prompts forbid text and the owner reviews sheets.
- Facing check against a mirrored anchor, grey-box silhouette IoU, palette distance (dPal, outShare) against a master palette: all need approved anchors, which do not exist yet.
- Canary prompts for model changes, attempt statistics per category, second-look sheets, a parser for the owner's reply, a night-graded in-context sheet with nearest neighbours: workflow pieces beyond this build.
- Hue rotation and accent masking in harmonise: harmonise is off by default; not needed before anchors.
- Poisson seam repair, focal-blob count in ground tiles, strip variants with shared edge bands: not built.
- Rig tools (register parts, "master pixels win" composite, pivots by inscribed circle, joint rotation test) and frame normalisation for frame-based fallbacks: belong to the A0 parts spike, which has no input yet.
- Astra: a frozen shared helper library for game modules, merge-by-colour and draw-call measurement, materials restricted to the palette module, reference-image IoU, staged passes, a "paint" post-process for baked art: not built (the palette is given in the brief only).
- Edges gates: G7 is used inside the native matte repair, not as a gate; G8 composite rings not applied (a dark outline is a dark ring over white by design, so it would fail every outlined sprite; the edge sheet covers it); G1 checks the outermost 1 px, not 2; G4 removes and counts specks instead of failing; G1 to G8 after the resize are measured for residue and halo only, not gated.
- KTX2: held in reserve by the docs.

## 10. Bugs found and fixed while proving

Required parts matched mesh names only (a wheel group failed) and reported once per view; status and bake resolved module paths differently; `check id=` refused code rows; view slugs mangled pose times (`top@90#roll@0.5`); heading frames failed the nose-up and mirror checks; the strip bleed test compared clamp extrusion with a transparent reference (255 levels); the drift plane used grid-centred instead of data-centred coordinates; the min-error cut moved a dark patch to a strip's edges (drift 0.007 to 0.036), now rejected for adding drift; already seamless swatches were cross-faded anyway; the encode edge gate measured the wrong pixel set (section 6); the tile prompt claimed a background route; bake imported the transitive `playwright` package instead of the declared `@playwright/test`.

## 11. Not tested, or known weak

- No real Codex output exists yet: the native route was tested on synthetic images and on legacy crops the pipeline itself had keyed; the chroma route on synthetic images, the research's E5 image and dark legacy sheets (distance mode), never on a real magenta-backdrop generation.
- The external remover was never executed (no rembg here); only the refusal and not-installed paths ran.
- Windows, PowerShell and Node 24 were not run. Bakes ran on software WebGL (ANGLE on Vulkan, llvmpipe); a GPU or another Chrome version may produce different bytes, which `force=1` would report as "same bytes as the earlier bake".
- Runtime proof used light (1,1,1) only and `depthTest: false`; the mip chain was tested for isolation, not against a CPU reference at minification.
- Dark-on-dark keying loses the boat's lower hull; sub-pixel pockets near converging spokes stay slightly translucent; the bamboo's ground ellipse is missed.
- `harmonise` and the style-outlier failure path never ran with approved anchors (none exist); `build=release` was not exercised with approved rows; page-count budgets were never reached.
- A far strip of 2,048 units at 1 texel per unit cannot be packed: with 2 texels of padding per side it needs 2,052 texels in a 2,048 page (checked with the packer).

## 12. Where the docs now disagree with what was built

- `docs/ART_BIBLE.md` section 3: "Magenta, not green"; the pipeline lets a row choose green (`keyColour`) for pink, purple or magenta subjects, as the edges research recommends.
- Section 3 step 2 lists typed crop rectangles for reference crops; measured, the bus and CNG rectangles keep 53% and 43% of the object and take in neighbours. `split` cuts by shape.
- Section 4 step 1 says ingest adds or updates the row; `ingest` requires the row to exist (placeholder first, as the skill says) and refuses byte-identical repeats. Anchors are approved manifest rows with `anchorFor`, whose files sit in git-ignored `masters/`, not in a committed `art-src/anchors/` folder.
- Section 4 step 2: bleeding happens last, on each finished page and mip level, not in the alpha step (sharp zeroes hidden colour on resize).
- Section 4 step 3 "a high-quality filter": lanczos2 on premultiplied pixels; baked code masters use their exact density ratio.
- Section 4 step 5 "pull colours toward the master palette": harmonise is a global Oklab move, off until anchors exist.
- Section 4 step 6: no free-tex-packer-core (it hard-codes WebP quality 90 without `exact` and has packing defects); per-game padding (scroller 2, open world 4 aligned to 4) and a custom mip chain, wrapped extrusion for tiles and strips.
- Section 4 step 7 "lossy WebP at quality 80 to 90": q85 to q95 with `exact` and `alphaQuality 100`, or lossless when no lossy setting passes the round-trip gate (the 1x and open-world pages in the proof).
- Section 4 step 8 table: many checks added (listed in the README); manifest rows gained fields: `kind`, `subject`, `chapter`, `source`, `module`, `views`, `triangleBudget`, `parts`, `symmetric`, `keyColour`, `merge`, `references` as `{ id, role }`, `anchorFor`, `codeProvenance`. Provenance `alphaRoute` values are `native | chroma | rendered | external | auto`, not `rembg`.
- Section 4 step 9: an edge sheet (`<game>-<category>-<date>-edges.png`) is written beside each contact sheet.
- Section 5 example `"scale": 64` per row: density comes from the game config (the row's `scale` overrides it, as in the proof).
- `docs/ARCHITECTURE.md` section 6 "Cut-outs use `alphaTest` and write depth" and section 17 "set `texture.colorSpace = SRGBColorSpace` on colour atlases": the verified contract is premultiplied upload with `NoColorSpace` and a decode in the shader; stock sRGB sampling gives up to 70 levels of error and bright fringes.
- `docs/ARCHITECTURE.md` section 9 "written as lossy WebP": sometimes lossless (above).
- `docs/scroller/ART.md` section 2 has no fixed block for strips; `prompt-blocks.json` carries a proposed strip block, printed with a warning. Its far strips of 2,048 units at 1 texel per unit do not fit a 2,048 page with padding, and a 3:1 Codex image is about 2,172 px wide at most.
- `docs/openworld/ART.md` and the scroller file say nothing of code-made assets; the pipeline bakes them (`source: "code"`, `bake`, module brief).
- `.agents/skills/lob-art-forge`: copying files by hand and writing the row is replaced by `prompt` and `ingest`; "palette harmonise" is off by default; the skill does not mention `check`, `split`, `smoke`, `status`, code rows or the edge sheet.
