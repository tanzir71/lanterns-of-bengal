---
name: lob-art-forge
description: Generate, bake, process, check, catalogue and pack game art for the Lanterns of Bengal games (side-view art for the night-walk scroller, top-down art for the open world) with Codex image generation or code-made three.js models, using the finished pipeline in games/tools/art. Use for any new or revised sprite, rig part, tile, strip, backdrop, prop or card image, for code-made asset modules, and for contact sheets and atlas builds.
---

# lob-art-forge

How art gets into a game. The pipeline is finished and tested: use it, do not rewrite it. References: `games/tools/art/README.md` (commands and every check), `docs/ART_BIBLE.md` (rules and order of work), `docs/scroller/ART.md` (side view) and `docs/openworld/ART.md` (top down). Read the README and the game's art file once per session before generating.

## When to use

- A milestone plan or the owner asks for art by id or by batch.
- An asset needs a revision, or the owner sent a contact sheet back.
- Atlases, frame maps or contact sheets need rebuilding.

Not for: lights, glows, flame, shadows, ripples, mist, dust, rain, fireflies, wires, the sky, icons and HUD shapes (drawn in code, SVG or CSS); any lettering (rendered at runtime); animation frames for the boy (he is a rig) or spirits (one image moved by vertices).

All commands run from `games/` as `node tools/art/run.mjs <command> key=value`. Never `--flags`.

## Before anything

1. `node tools/art/run.mjs status`: what exists, what is missing, what failed last time.
2. The row must exist in `games/art-src/manifest.json`: id, game, category, kind, real size in metres, anchor, subject sentences, status `placeholder`, `source` (`image` or `code`). The game must already draw a placeholder with that id and size.
3. Check where the project is in the order of work (`docs/ART_BIBLE.md` section 3). Before the smoke test there is no background route; before anchors are approved, generate nothing but the smoke test and the anchors. Approvals are recorded in `docs/STATUS.md`.
4. Pink, purple or magenta subjects get `"keyColour": "green"` in the row.

## An image-made asset

1. `prompt id=<id>`. It prints the exact prompt (subject, fixed block, background), whether to set `transparent_background`, and the approved anchors to attach with their roles. Use exactly that text, one call to the image tool. Do not edit the block, add a scene or chain edits.
2. Find the saved file. The tool can report success without saving: if there is no file, generate again.
3. `ingest id=<id> from=<file> model=<the model the tool reports>`. It refuses a missing, undecodable or repeated file and records provenance.
4. `check id=<id>`, then open the proof image it writes in `games/tmp/`. On failure, read the printed fix. Usually it means regenerate with one change. At most three retries; then leave the row as `candidate` with a note.
5. Set the row to `candidate`.

## A code-made asset

1. `prompt id=<id>` prints the module brief: the contract (`build(THREE, opts)` returning an Object3D in metres, origin on the ground at the footprint centre, front +X, up +Y), the size, the triangle budget, the palette constants and the forbidden APIs (lights, lit, node or TSL materials, loaders, network, clocks, unseeded randomness).
2. Write the module at the row's `module` path under `src/<game>/models/`. Keep shapes clean and readable at game size.
3. `bake id=<id>`, then `check id=<id>`. Fix what the bake checks report (size against the manifest, floating parts, budget, determinism and so on).
4. Record `codeProvenance` (module SHA-256 and the model you are) once accepted.

## Build and review

1. `npm run art`. It bakes, processes, checks, packs, encodes and writes contact sheets and edge sheets to `art-src/_review/`. It must exit 0.
2. Open the contact sheet and the edge sheet. Check bases on the ground line, edges on dark and light, sizes beside neighbours, projection (side-on, or straight down with the nose up), no painted shadow, glow, ground or text. Then look at the asset in the running game by day and at night (`lob-verify-loop`).
3. Ship the sheets (`lob-ship`) with a preview note that lists the ids and asks for the reply the sheet shows ("ok all except ...").
4. The owner approves or rejects by id. Record `approved` or `rejected` in the manifest and the decision in `docs/STATUS.md`. Only approved rows go into a release build.

## Never

- Type a crop rectangle, cut a sheet by cells, or flood-fill a background. Use `split` (shapes on keyed alpha).
- Overwrite a master, edit one without recording `humanEdits`, or copy generated files by hand.
- Relax a threshold in `art.config.json` to pass an asset. A threshold changes only with a measured reason, followed by `selftest`. The file is pinned: the push is refused until the owner accepts the change.
- Use the chroma-key script bundled with Codex's image skill, or rembg's default model.
- Edit `games/tools/art/` without running `selftest` (59 assertions) afterwards and saying why in the plan. The folder is pinned: put the change in its own commit, write it under Blockers in `docs/STATUS.md`, and stop; the owner reviews it before it can be pushed.
- Treat your own look as approval.

## Budget

Each image uses the Codex plan allowance three to five times faster than a text turn. Generate only ids on the current list, in order, and report how many generations a batch took. If the allowance runs short, stop and tell the owner; the API-key route is his call.

## Output

For each asset: a master in `art-src/masters/`, a complete manifest row, a passing `check`, a contact sheet on the preview page, and a list for the owner of what awaits approval.
