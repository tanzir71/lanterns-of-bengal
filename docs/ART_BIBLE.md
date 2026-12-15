# ART BIBLE

How both games look and how their art is made, checked and catalogued. The procedure is packaged as the repo skill `lob-art-forge`, the tools are documented in `games/tools/art/README.md`, and this file is the reference behind both. What is specific to each camera is in `docs/scroller/ART.md` (side view) and `docs/openworld/ART.md` (top down).

## 1. Identity

The prototype's identity is a small warm light in a very old night: deep blue-black, mist, and lantern gold. Both new games keep that identity but move it out of the paint and into the renderer.

- **Art is painted for flat, neutral daylight.** No painted night, no glow, no light beams, no cast shadows, no motion lines. The renderer supplies time of day, darkness, lantern pools and window glow through the light buffer. One set of art serves day, dusk and night.
- **By day:** soft overcast delta light. Paddy greens, clay and brick reds, tin greys and blues, river grey-green, sand, sun-bleached cloth. Muted and earthy with a few saturated accents (a painted rickshaw hood, a sari, a red krishnachura canopy).
- **By night:** the light buffer's ambient falls to a deep blue close to the prototype's background `#050815`, and every light is warm, close to the prototype's accent `#f6c36b`. Spirits are the only cold lights.
- **Hand-painted, not pixel art.** Soft gouache shapes, an even dark-brown outline, flat shading with at most two tones per material. Linear filtering.
- **One world, two cameras.** The same people, objects and places appear from the side in the night walk and from above in the open world. They share a palette, an outline weight and a model sheet; they never share pixels.
- **Restraint.** Overusing any element makes it cheap: one or two accent colours per screen, glow only where there is a real light, decoration only where a real object would carry it.

Once anchors are approved, their colour statistics become the reference for each category: later assets that stray are flagged, and a gentle correction is allowed only when it is small (section 4).

## 2. Rules for every generated image

What Codex's image tool is, as of December 2026 (read from Codex's open-source client and OpenAI's documentation): one tool, `image_gen`, usually reached through the bundled `$imagegen` skill. The client fixes the model (gpt-image-2 by name), quality and size to "auto", and one image per call. The agent can set only the prompt, `transparent_background` (true or false) and up to five reference images. There is no seed, size, quality, mask or fidelity setting. Images come back at about 1.57 million pixels whatever the requested shape (for example 1254 by 1254 or 1672 by 941), saved by Codex under `<CODEX_HOME>/generated_images/<thread>/<call>.png`. A failed save is silent: the image shows in the chat, the call reports success, and no file exists. GPT-6.3 Astra (11 December 2026) changed none of this.

1. One object per image. Never a sheet, a grid, a set of variants or several animation frames in one image. (The exceptions are the boy's parts sheet and the frame fallback, `docs/scroller/ART.md` section 4, both split by shape, never by typed rectangles.)
2. One call per asset, with the prompt printed by `node tools/art/run.mjs prompt id=<id>`: the subject sentences from the manifest row, then the fixed block for the view, unchanged, then the background text the smoke test chose. Never write a block or a background by hand. Record the model exactly as the tool reports it; never assume it.
3. Attach only approved anchors as references (at most five), each with its role (style, palette, scale, model sheet, identity). The `prompt` command lists them.
4. Never ask for lettering. Bangla and English text is drawn at runtime.
5. Bring every result in with `ingest`, which fails loudly if the file is missing (the silent save failure), does not decode, or is an exact repeat of an existing master, and records the SHA-256, the size, the alpha channel and the content credentials it finds. Never copy files by hand and never write into `assets/` at the repository root.
6. Never overwrite a master. A retry is the next version, `<id>-v<n+1>.png`.
7. Generate each asset in one step from approved references. Do not chain edits: detail and colour drift with each edit.
8. Pink, purple and magenta subjects (saris, rickshaw art, krishnachura flowers) are generated on the green key instead (`"keyColour": "green"` in the row): a magenta key makes those colours half transparent.
9. Scale is never trusted from the generator and bounds are never typed by hand. The real size is in the manifest; the rectangle comes from the alpha channel; the pipeline resizes once.
10. Your own look at an image is not approval. Vision models miss swapped limbs and small projection errors; the checks run first and the owner approves.

Describe the subject in one to three plain sentences: what it is, its materials and colours, what must be visible from this camera, with real details from `docs/openworld/WORLD.md`. Do not describe a backdrop or a scene: a backdrop described in the prompt overrides the background request.

## 3. Order of work

Art never blocks code: every id exists first as a placeholder of the right size, drawn in code.

**Step 1. Smoke test (5 images, milestone A0).** It settles what the image tool returns now, because its transparency has changed during 2026: the native transparent background was reportedly withdrawn from the public API for this model around 1 October, and where its alpha was measured, opaque areas sat at 252 to 254 with grey or white halos.

1. A cycle rickshaw from the side with `transparent_background` set.
2. The same prompt on the magenta backdrop, without the flag.
3. A ground-top strip (strip block).
4. A corrugated tin wall swatch (tile block).
5. A banana plant from the side.

Save them as `games/art-src/masters/_smoke/smoke-1-*.png` to `smoke-5-*.png` and run `node tools/art/run.mjs smoke`. It prints size, alpha histogram, margin, halo, haze, key spill, a painted-checkerboard test and the seams, then a verdict:

- **native alpha** if image 1 has real alpha and passes every alpha and framing check;
- **chroma key** if image 2 keys cleanly (the default until the smoke test says otherwise);
- **background removal** if neither does. That route needs Python, rembg and a model download that are not in the repository: stop and ask the owner. Only MIT or Apache-licensed models are accepted (BiRefNet, BEN2 base, the anime segmentation model); rembg's default BRIA model and RMBG 1.4 and 2.0 need a paid licence for commercial use, and the tools refuse them.

Set `prompt.backgroundRoute` in `games/art-src/art.config.json` to the verdict and record the numbers in the milestone plan. Do not use the chroma-key script bundled with Codex's image skill: it sets every transparent pixel to black, writes lossy WebP, and in a test against known alpha punched holes into pink areas and kept the cast shadow.

**Step 2. Reference crops.** Cut colour and detail references from the prototype's sheets with `node tools/art/run.mjs split from=../assets/<sheet>.png out=art-src/masters/_refs/legacy` (inside the git-ignored masters folder; the crops are for looking at, not for attaching, since only approved anchors may be attached), which separates objects by shape. Do not use the prototype's crop table: measured against the shapes, its bus rectangle keeps 53% of the bus and its CNG rectangle 43%, and both take in neighbours. Reading the legacy files is allowed; they are never modified and never shipped in a new game. Those sheets are night scenes with painted glow and cast shadows, in mixed projections: use them for palette, materials and character only. Their dark backdrop also defeats any keyer on dark-on-dark objects (the boat's lower hull is lost), which is one more reason new art is generated on a bright key.

**Step 3. Style anchors.** Each game's art file lists its anchors. The night walk's come first and include a model sheet of the boy from the side, the front and above, which both games use. Anchors are rows with `anchorFor` set (the categories they guide) and are approved by the owner by eye from a contact sheet. From then on only approved anchors are attached as references.

**Step 4. Batches.** One category at a time, in the order each game's art file gives: `prompt`, generate, `ingest`, `check`, then `npm run art` and a contact sheet for the owner, who approves or sends back by id. At most three retries per asset, each changing one thing; then leave it as `candidate` with a note.

**Step 5. Pack and place.** `npm run art` packs, encodes and writes the frame maps; the game swaps placeholders for art by id; take day, dusk and night screenshots.

## 4. Pipeline

Finished and tested tools, in `games/tools/art/`, documented in `games/tools/art/README.md`: `npm run art` runs everything, `node tools/art/run.mjs <command> key=value` runs one step, and `selftest` (59 assertions on synthetic images) must pass before any change to the tools is relied on. Every threshold is in `games/art-src/art.config.json` with a one-line reason; relaxing one to pass an asset is not allowed. Outputs are byte-identical across runs.

**Two sources, one path.** A row's `source` is `image` (a generated image) or `code` (a three.js module written by the agent, rendered by `bake` in headless Chromium into a master with exact alpha, scale and projection; section 9 of each game's art file says where that is worth trying). From the master on, both go through the same steps and checks, and a row may carry both so the owner can compare them on one sheet.

1. **Alpha.** Route `native` snaps alpha below 12 to 0 and 247 and above to 255, and repairs a white or black matte only if the repair measurably helps. Route `chroma` estimates the backdrop from the image itself (a real "pure magenta" backdrop measured 223, 12, 217), builds a per-region plate, counts as background only key areas connected to the border plus enclosed pockets that match the key closely (bus windows, gaps between spokes), keeps soft alpha only within 2 px of the edge, unmixes the key from edge colours, decontaminates and despills, and removes a soft generator shadow on the key, reporting it. Route `rendered` is for baked code models. Against a known alpha, this keyer's mean error was about 0.0015.
2. **Measure.** Shapes, specks (removed and counted), one object only (a detached piece that belongs, such as a flame, needs an explicit `merge` with a reason), margins, base on the ground line (side view) or centre of mass and nose-up symmetry (top down), corner marks, painted ground patches, glow and haze.
3. **Trim and scale.** Trim to the alpha bounds and resize once, with lanczos2 on premultiplied pixels, from the row's real size: 160 texels per metre for side-view play-plane art with an 80 set built from the same master, 64 px per metre for top-down art (32 for rows marked `long`). One scale factor; the trimmed aspect must match the manifest within 10% (warning) or 20% (failure); never stretched.
4. **Tiles and strips.** Measure the wrap seam; if it shows, repair it with a minimum-error cut or a cross-fade, keep whichever is lower without adding a lighting ramp, and prove it by tiling. Swatches that are already seamless are left alone.
5. **Harmonise.** Off until anchors exist; then a gentle, measured Oklab adjustment, and a larger correction means regenerate.
6. **Pack.** An in-house deterministic packer (the pinned free-tex-packer-core was found to rotate frames, write a fixed pivot, extrude with an average colour and drop colour under transparent pixels, so it is not used). Power-of-two pages up to 2048. Night walk: 2 texels of padding, no mipmaps, pages per chapter. Open world: 4 texels of padding, frames aligned to 4, and a short mip chain to level 2 built per sprite so no level mixes neighbours. Tiles and strips get a wrapped extrusion. Edge colour is bled into transparent texels last, on each finished page and level (any earlier and sharp's resize zeroes it again). A sampling test checks that every frame sampled on its page matches the frame alone within 1/255.
7. **Encode.** WebP with `exact` (otherwise lossy WebP rewrites the colour under transparent pixels and undoes the bleed) and lossless alpha. The smallest of lossless and quality 85, 90 and 95 that keeps alpha exact, at least 36 dB and edge-composite error within limits wins. In the test, the 2x night-walk page shipped lossy at a third of the lossless size; the 1x page and small open-world pages failed every lossy setting and shipped lossless.
8. **Validate.** Every failure stops the run and prints the asset id, the check, the measured value, the limit and what to do. The checks and their meanings are listed in the README: manifest and naming, alpha (route, backdrop, key collision, haze, opaque interior, partial-alpha band, glow, residue, spill, halo, cast shadow), framing, projection, marks, dimensions, tiles and strips, style outliers against approved assets of the same category (warnings until eight exist), duplicates, harmonise, every bake check for code rows, pages and encode.
9. **Contact sheets.** `art-src/_review/<game>-<category>-<date>.png` on mid-grey and night blue, objects at true relative size on one baseline, failing cells first, with an edge sheet beside it at 2x on near-black and near-white. About one cell in twenty is a known-bad canary (the key stays in the local `tmp/` folder), because people miss more defects when defects are rare. The sheet tells the owner how to reply: "ok all except 3, 7", then a reason for each. Sheets are published on the preview page (`docs/SHIPPING.md`).

What the checks cannot see: whether an asset is appealing, whether a view is truly side-on or top-down when it is only slightly off, whether a subject reads at a glance, and text that is not a corner mark. The owner's contact-sheet review is part of the pipeline, not a formality. Two known weak spots, found on the prototype's art: an object as dark as its backdrop loses those parts (generate on a bright key, never a dark one), and the ground-patch check missed two small painted ground ellipses (look at the bases on the edge sheet).

**What lives where.** Masters (`art-src/masters/`) are git-ignored: this repository is public, its root is the published site, and several hundred source images would bloat it. Anchors are masters too. The owner backs up the masters folder; without it, the pipeline validates the committed manifest and atlases, lists what is missing, and rebuilds nothing. The manifest, config, prompt blocks, contact sheets and built atlases are committed.

## 5. Manifest row

One manifest for both games, `games/art-src/manifest.json`, validated by the schema in `games/tools/art/lib/schema.mjs` (the full list of fields is there). A typical image row:

    {
      "id": "veh-rickshaw",
      "game": "openworld",
      "category": "vehicle",
      "kind": "sprite",
      "subject": "A cycle rickshaw with a painted hood folded down ...",
      "file": "openworld/vehicle/veh-rickshaw-v2.png",
      "sha256": "of the master file",
      "sizeMetres": { "length": 2.4, "width": 1.1 },
      "anchor": "centre",
      "heading": "front-up",
      "symmetric": true,
      "status": "approved",
      "source": "image",
      "keyColour": "green",
      "references": [{ "id": "anchor-ow-rickshaw", "role": "style" }],
      "provenance": {
        "date": "YYYY-MM-DD", "tool": "codex image_gen", "modelReported": "as the tool reports it",
        "prompt": "the exact prompt", "alphaRoute": "chroma", "humanEdits": "none",
        "pixels": { "w": 1254, "h": 1254, "alpha": false },
        "c2pa": { "present": true, "generator": "as found in the file" }
      }
    }

A code row has `source: "code"`, `module` (a file under `src/<game>/models/`), `views` (for example `["side"]`, `["top", "top@90"]` or `["side#walk@0.25"]`), `triangleBudget`, and `codeProvenance` (the module's SHA-256 and the model the agent names). Density comes from the game's configuration; a row's `scale` only overrides it. `file` is relative to `art-src/masters/`. Status values: `placeholder`, `candidate`, `approved`, `rejected`. Only `approved` rows are packed into release builds; development builds, which the preview site serves, pack approved and candidate.

## 6. HUD and interface

- Both games inherit the prototype's tokens: background `#050815`, accent `#f6c36b`, warm off-white text, thin cool-grey lines, generous spacing.
- Preserve the original game's retro look. Use Doto for Latin game titles and Intel One Mono for labels. Match the prototype's cream Consolas prompts with Intel One Mono as the fallback. Use Space Grotesk for section headings, Inter for body text, Baloo Da 2 for Bangla titles and Hind Siliguri for Bangla body text. Vite bundles the fonts locally. Regular and bold only. No italics anywhere.
- Use the prototype's square corners, dark translucent controls, layers of blue-black hills, low mist and warm pools of lantern light as visual references. Keep text sharp when using a coarse pixel grid for the scene.
- The accent colour marks one thing per screen: the current objective or the primary action. Everything else is quiet.
- HUDs are small and sit at the edges; each element appears only when it means something.
- Take inspiration from the prototype's landing page; do not copy its layout or hero.

## 7. Provenance and disclosure

- The prototype's sheets were generated with Google's tools (they carry Google content credentials and a visible sparkle mark). They remain in the original game and serve the new games as references only.
- New art is generated in Codex. OpenAI says its images carry C2PA content credentials and an invisible watermark; `ingest` records whether the credential is present in each master. Encoding to WebP strips it (sharp drops the chunk even when asked to keep metadata), so the untouched masters and the manifest are the record. OpenAI's terms assign output rights to the user, but purely prompted images are generally not protected by copyright in the United States; the project's protectable value is its code, design, writing and curation.
- The repository is public: every prompt, manifest row and source image committed is public too.
- Stores and portals that ask must be told the art is AI-generated: Steam requires disclosure of pre-generated AI content that players see (its form was rewritten in January 2026); itch.io requires it of asset creators and sources disagree on games; Google Play's AI-content policy does not cover apps that merely show AI-made art; no Apple requirement was found.
- Rickshaw painting is a living craft. Credit painters wherever a real style is referenced, and prefer commissioned panels for anything shown large.
