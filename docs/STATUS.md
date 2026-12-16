# STATUS

The ledger. Read this first in every session; update it last. Keep it short: the plan files hold the detail.

## Now

| | |
|---|---|
| Milestone | Development preview through O6 and the island cards. Content, music and release review remain open. |
| Current plan | [Night walk](plans/s7-night-walk.md), [char](plans/island-char.md), [open world](plans/o6-dolil.md) and [offline edition](plans/island-offline.md) |
| Last site commit and build | `ecb4211`, [build aab62f5](https://tanzir71.github.io/lanterns-of-bengal/preview/?v=aab62f5), GitHub Pages reported built at 13:15 Dhaka |
| Live site | [GitHub Pages](https://tanzir71.github.io/lanterns-of-bengal/) serves the root of `main`. |
| Prototype baseline | `15d13fcf88537b19602f14fdaf0f0ba857135ec6` |
| Branch | `main` only. A push to `main` is the deploy. No GitHub Actions. |

## Blockers and questions for the owner

The owner waived the phone checks and test runs. Use documented defaults until reviewed. No playtest, performance measurement or release sign-off is implied.

- The owner approved the boy and painted rickshaw on the [first sheet](../games/art-src/_review/scroller-anchor-2026-12-15.png). The side and top model are comparison material only. The painted rickshaw has warnings for margins and proportions. The owner also approved the [banana, riverbank, house and firefly jar](../games/art-src/_review/scroller-anchor-2026-12-16.png), and [all 14 village ground paintings](../games/art-src/_review/openworld-ground-2026-12-16.png). The owner approved all six [overhead village paintings](../games/art-src/_review/openworld-anchor-2026-12-16.png). The boat and rickshaw have narrow margin warnings. The boy uses the route 3 cut-out rig with joint surfaces drawn in code. Further production scenery and commissioned panels remain outstanding. No protected pipeline or art threshold was changed.
- The owner approved all [six roof finishes](../games/art-src/_review/openworld-roof-2026-12-16.png) and both [basket and lantern](../games/art-src/_review/scroller-part-2026-12-16.png). Keep the cutouts' painted proportions because their margins are narrow.
- All [eleven wall finishes](../games/art-src/_review/openworld-wall-2026-12-16.png), [six path and bridge pieces](../games/art-src/_review/scroller-kit-2026-12-16.png) and the [darker drifter](../games/art-src/_review/scroller-spirit-2026-12-16.png) have owner approval. The brick has a soft edge and the ghost a narrow margin. The owner approved the [nine painted residents](../games/art-src/_review/openworld-people-2026-12-16.png) then flagged that the vendor’s head looked cropped. The owner rejected the hip carry and approved the forward grip in cell 7. All nine are included. Five split figures have narrow margins and the lungi has a colour warning.
- On the [updated kit sheet](../games/art-src/_review/scroller-kit-2026-12-16.png) the tied bamboo deck (3), bamboo upright (6) and stone step (7) await the owner’s decision. The step has a soft edge. The other six remain approved.
- The shipped effects and ambience come from four CC0 sources. The trial used 40 credits. Under the owner's delegation I chose [Night Walk Title 2](https://suno.com/song/a012330d-3959-4dda-8807-e299a25b3be0) and [Shondha 2](https://suno.com/song/a6b8d844-2e85-4b29-bc39-3657eaa94550) by duration and bar count. Keep the cue sheet for later batches. No original-game audio is included.
- Under the owner's "you decide" instruction, the nw-2 takes to download are [Ghat 3](https://suno.com/song/1e57cba5-f071-4304-bdd1-3982530c5d7a), [Beel 1](https://suno.com/song/0c8dbbc5-a010-4511-9455-d9e6bcec8f28) and [Bash Bagan 3](https://suno.com/song/a89a3ca2-c5a5-4ed5-a6fa-712b351a0a60). Chosen by duration and approximate bar count at the requested tempo. No listening review. These three tracks have not been downloaded or added to the runtime yet.
- Suno stopped on a human verification screen while generating Bhor pair two. The browser has been handed to the owner. Balance shown was 1,190 after 22 clips. Confirm whether Bhor finished before continuing. The two selected trial tracks are in the build. The [ledger](../games/audio-src/music/LEDGER.md) records takes, allowance and downloads.
- The night story previews start at the crossing, home or the crossroads. Both art sets have procedural fallbacks. 102 image generations so far, including 15 for walls, 12 for terrain, four for the revised drifter and 14 for the overhead people. The bamboo strip and stone step use the same single-shape extraction as the grass and brick. No guard changes.
- The map, ferry, battery rickshaw, bus yard, weavers and garden visits are independent of the campaign. Current work includes authored route networks, closed and flooded crossings, local fares, vehicle charging, scheduled boats, bus stops and conductor pay. Code-generated district details remain replaceable.
- Campaign saves are separate. Direct links to scene selection, individual walks and the yards run without writing campaign autosaves.

## Decisions

Decisions the owner has made, newest first. Agents: record the owner's words and the date; do not record your own guesses here.

| Date | Decision | Where it applies |
|---|---|---|
| 2026-12-16 | "hand looks twisted behind vendor", then "Approve this pose" | Use the replacement with both arms forward, a clear hairline and the basket in the right hand. |
| 2026-12-16 | "Approve all nine", then "ped cendor head gets cropped" | Village people. Revise cell 7 so the vendor’s head is fully visible. |
| 2026-12-16 | "the camera zoom on top view is too close to the character" | Widen the overhead view on foot and in vehicles. |
| 2026-12-16 | "Approve the darker drifter" and "should be slightly above ground" | Use the revised painting for low patrols along the path. |
| 2026-12-16 | "Make it darker and more eerie" and "Approve all six" | Replace the pale ghost. Use clay, soil, brick, grass, wooden end and plank. |
| 2026-12-16 | "the people assets in top down view are also not good." | Rework residents and the player, including how they move. |
| 2026-12-16 | "ghost hovers doesn't move, controls are weird." | Work on ghost behaviour, prop arrangement, controls and the feel of the games. |
| 2026-12-16 | "Approve all 11 walls" | Entire wall sheet. |
| 2026-12-16 | "approve all six roofs, the basket and the lantern. keep going" | All six village roof materials, mango basket and brass lantern. |
| 2026-12-16 | "Approve all 14" | Full overhead ground sheet, asphalt to river. |
| 2026-12-16 | "Approve only the house and banana plant", then "also approve jar" and "also approve bank" | All four new side-view paintings. |
| 2026-12-16 | "Approve all six" | Overhead reference sheet, cells 1–6. The nouka, paddy, palm, player, rickshaw and tin roof. |
| 2026-12-16 | "you decide" | Delegated soundtrack selection and choice of takes to keep and download, including the style for later chapters. |
| 2026-12-15 | "Approve the boy and painted rickshaw" | Cells 1 and 2 of the 15 December scroller anchor sheet. Use the painted rickshaw. |
| 2026-12-15 | "Keep the puzzle without a named spirit" | Three optional char walks after dawn |
| 2026-12-15 | "the visual don't need to be pixelated, just the text, fonts, etc is fine." | Keep the retro type. Use smooth scenery, characters and vehicles. |
| 2026-12-15 | "skip all testing and just finish the whole roadmap" | Continue through the milestones without waiting for playtests or running test suites. Retain the push guard. |
| 2026-12-15 | "try to preserve the existing font and retro gaming aesthetics of the original existing 2d game" | Both games and preview, `docs/ART_BIBLE.md` section 6 |
| 2026-12-15 | "any music it needs should be generated via suno, and sound effects from open source resources"; "have it do it via built-in browser" | `docs/AUDIO.md` (ADR-025) |
| 2026-12-15 | "never use github actions, directly push to main" | Shipping: the built site is committed and published from the branch root (ADR-020) |
| 2026-12-15 | Codex builds in milestones and pushes directly to `main`, so each one can be previewed from GitHub Pages | `docs/SHIPPING.md`, `docs/ROADMAP.md` |
| 2026-12-15 | Build both: the upgraded 2D scroller and the open-world game; three.js; assets from Codex image generation; the old code preserved | Everything |
| 2026-12-15 | The repository is public | Everything committed is published |

## Open decisions

| Decision | Default until decided | Decided at |
|---|---|---|
| Performance go or no-go; default resolution cap | 1,080 lines, 720 in the performance setting | Gate F3 |
| Open-world camera: straight down, slight lean, or isometric | Top-down perspective with a tilt slider (ADR-001) | Gate O0 |
| The boy’s animation | The side master is approved. The moving rig uses the same painting with route 3 joint masks. Measurements are deferred. | Gate A0 |
| Background route for generated art: native transparency or the magenta key | Magenta key, until the smoke test's verdict | A0 smoke test |
| Code-made assets (three.js modules baked by the pipeline) for hard-surface categories | Painted images everywhere; code-made only where the owner chooses it from a side-by-side sheet | Gate A0 (worth trying?), then S4 and O3 per category |
| Image route: built-in tool only, or API key for bulk batches | Built-in tool | A0 smoke test |
| Remove the unused free-tex-packer-core from `games/package.json` | Leave it (unused; the pipeline packs in-house) | Any time |
| Night-walk controls: slide zone and tap, or classic buttons, as the default | Slide zone and tap; classic as an option | Gate S1 |
| Oil as the only health, no hearts | Yes | Gate S2 |
| Working names (Jonakipur, chapter names, spirit names, jhamela, para tiers) | Keep as placeholders | Any time; they live in the string tables |
| Open-world physics: planck or Rapier 2D | planck (ADR-005) | Gate O1, from sim step times on the owner's phone |
| Player character in the open world: the lantern boy, grown | Yes | Before the O3 people batch |
| Distribution: this site only, or portals and stores too | This site only | Before O5 closes |
| Bribery as a mechanic | Out | With distribution |
| Root README and landing page mention the new games | Owner's files; unchanged | Gates S7 and O6 |
| Suno plan for shipped music | A paid plan (Pro or Premier) at the time of each download, so the downloads carry commercial rights | Before batch nw-1 (S4) |
| Music cue wording | The cue sheet as written; the nw-1 trial decides whether chapters 2 to 5 keep it | Gate S4 |
| Voices: the caller and Bangla barks | None in open libraries; owner records, or the caller is a wordless hum | Before S6 (caller), O4 (barks) |
| Royalty-free but not open sound bundles (for example the Sonniss GDC archive) | Not used | Any time |
| Sound effects and ambience | From open-licensed libraries only (CC0, CC-BY with credits) | Decided 15 December 2026 |

## Where the handover departs from the research reports

Three reports are in `docs/research/`. The handover documents are the ones to follow. Differences:

Open-world report (written before the dependency set was installed together):

- It lists a seeded-random library; the handover uses a small in-house generator (ADR-007).
- It mentions lint; the handover uses `tsc` strict plus `check:layers` and no ESLint (ADR-008).
- It lists the atlas packer at 0.3.8; 0.5.0 is pinned.
- Its first-slice art count (125 to 140) includes lights and effects; the handover draws those in code, so its list is about 100 images.
- It describes a single game under `openworld/` published at `/play/`, built in phases 0 to 6, with a GitHub Actions deploy. Now: two games in `games/`, published at `/scroller/` and `/openworld/`, milestones F, O0, A0, S and O, and no Actions.

Side-scroller report:

- It calls the three per-scene goals "seals"; the design calls them goals, each earning a wick. Same three: every firefly jar, the lantern never out, every lamp lit.
- Its chapter places, traversal elements and third lantern upgrade differ in detail from `docs/scroller/DESIGN.md` sections 8 and 13. The design is the contract; all of it is the owner's to rename.
- Its rules for the besho bhoot, the headless walker and the caller are worded a little differently from the design's table (section 9). The design's wording is the one tests are written against.
- It counts about 158 accepted images for the whole night walk; `docs/scroller/ART.md` lists about 140. The asset list in that file is the working one.
Art pipeline report:

- Its per-category table is a starting view; the owner's choices at A0, S4 and O3 decide, and are recorded under Decisions.
- The earlier reports' art advice (a 1 px edge contraction, magenta only, free-tex-packer-core, quality-80 WebP, a typed crop table) is superseded by `docs/ART_BIBLE.md` and `games/tools/art/`.
- Its recommendation to stop agents from quietly editing the pipeline is done: the pre-push hook pins `games/tools/art/`, `art.config.json` and `prompt-blocks.json`.

Side-scroller report (delivery):

- It suggests keeping one previous generation of hashed files in `/_app/`. Not done: preview links carry a version, and the cost is repository growth (risk 12).
- Its other delivery recommendations are adopted: the hook and its script list live under `.codex/`, the guard scripts are pinned by hash, the rules draft forbids the hook-skipping and force spellings it can match, `deploy:wait` compares the live prototype with the baseline, three.js gets its own chunk, pushes are paced, and `check:site` has a size budget.
- It has the old workflow file removed in F1; `docs/KICKOFF.md` has the owner remove it in pre-flight, before his first push, and F1 confirms it.

## Known issues

Phone behaviour, frame budgets, scene completion, handling, save migration, offline installation and language review remain unverified. The preview still needs further artwork and the remaining music. The radio carries text bulletins and the two kept Suno themes, switchable on the phone. The open-world score still awaits its own title and night cues. The town, port and capital have district-specific trips and scenery. The extra buildings, painted goods, rail cars and market awnings still use procedural artwork. Campaign replay sources are present but have not been run. The Dolil replay uses route waypoints between destinations. Art experiments and release evidence remain outstanding.

## Session log

One line per session: date, milestone, what was pushed (commit, build id, live or not), what is next.

- 2026-12-16 13:15 Dhaka · Pages published `ecb4211`, build `aab62f5`. The darker drifter, thumb controls, village scenes, six path pieces, eleven wall finishes and temporary pedestrian costumes are live. No test runs. Offline ZIP rebuilt.

- 2026-12-16 12:37 Dhaka · Pages published `a1468f3`, build `35bd446`. All six roofs, the basket and brass lantern are live. Push guards passed on the 20.3 MB site. No test runs. Offline ZIP rebuilt.

- 2026-12-16 02:07 Dhaka · Pages published `42df644`, build `28a7478`. Both push guards passed on the 20.2 MB site. The new map, walkways, town and city fares, scheduled river traffic, charging stops, conductor work and market scenery are live. Two art decisions and human verification in Suno remain open. No test runs. Offline ZIP rebuilt.

- 2026-12-16 01:48 Dhaka · Pages published `031d4bc`, build `97fddde`. Both guards passed for the 20.1 MB site. The two review sheets, radio ride, saved fireflies, native atlas rendering and endless route generator are public. No test runs. Offline ZIP rebuilt.

- 2026-12-16 01:28 Dhaka · Pages published `d844a86`, build `e064677`. The four new night walk paintings, carrier rig, sunrise, parcel saves, water and 14 village surfaces shipped. Both push guards passed for the 18.4 MB site. No test runs. Offline ZIP rebuilt.

- 2026-12-16 01:07 Dhaka · GitHub Pages published `33e4bb8`, build `8cf2842`. Both push guards passed for the 14.1 MB site. Six overhead paintings in the game, the new landing visit, two draft editors and replay source. No test runs. Offline ZIP rebuilt.

- 2026-12-16 00:57 Dhaka · GitHub Pages reported `c343c88` built. Both push guards passed for `ee2268a` (13.8 MB). Added ten paintings for review, a recoverable guide and return crossing, lamp-based parcel recovery and new visits. The offline ZIP is in games/tmp. No gameplay tests by request.

- 2026-12-16 00:28 Dhaka · Pages reported `c18d7b7` built. The push guard confirmed the prototype and matched the 9.6 MB site to build `ac6cbbc`. Selected trial themes, junctions, left-hand traffic, street conversations, neighbourhood work, fine settlement and separate kite, carrom and cricket games. No gameplay tests by request.

- 2026-12-16 00:01 Dhaka. GitHub Pages published `2c6a946`, build `161bea4`, including the eight soundtrack choices. Both push guards passed.

- 2026-12-15 23:55 Dhaka. Pushed `5f17cbc`. GitHub Pages reported the same commit built at 23:55:35. The hook confirmed all seven legacy paths unchanged and matching generated files (2.5 MB). No post-F1 gameplay tests were run. Next is the Suno trial and approval of further art.

- 2026-12-15 23:53 Dhaka. Built both games and a separate offline package (`3f82583`). The char has three lamp puzzles without a named spirit. The expansion adds haat trade, town, port, capital, monsoon, fishing, jobs, buses, family and wallet features, four encounters and festival games. Seven image generations produced two approved masters. The offline archive and masters stay local.

- 2026-12-15 23:26 Dhaka. Combined F2–O6 development preview `0a19411`, build `9ff58e2`, published by Pages. The source compiled and the mandatory push guards passed. The owner waived all test runs after F1. Vite reported the shared 528 kB uncompressed three.js chunk over its 500 kB warning threshold.

- 2026-12-15: Handover written for two games and direct push to `main`. Nothing built yet. Next: owner pre-flight, then F1.
- 2026-12-15: Art pipeline delivered finished in `games/tools/art/` (selftest 59 of 59 on Linux; proofs on the prototype's sheets and in headless Chromium). Not yet run on Windows or on a real Codex image: that is A0.
- 2026-12-15 pre-flight. Confirmed branch publishing, activated the default branch ruleset against deletion and force pushes, removed the old workflow, and enabled `.codex/git-hooks`. Restricted the Windows Users group to read and execute on this checkout. Node 24.23.0, `npm ci`, Chromium install, legacy and site checks passed. The draft policy returned allow and forbidden as expected. Used the step 6 fallback to leave the protected `.codex/` files untouched.
- 2026-12-15 22:26 Dhaka. Pre-flight `42d64cb`, build `474b6fd` live after 31 s. All five repository skills were available.
- 2026-12-15 22:37 Dhaka. F1 `cac1d91`, build `01f6104` live after 21 s. Staging, commit and push ran without prompts. The hook printed both checks. Chromium opened both games from the live preview and loaded the hashed files. The live prototype matched the baseline and responded to movement.
- 2026-12-15 22:47 Dhaka. F1 `d034f9b`, build `c4ef078` live after 31 s. Restored Doto and Intel One Mono to the new screens and preview, with pixelated river scenes. Clean-clone verification, the push guard, live font and navigation tests, baseline comparison and original game movement all passed. Next is the F1 phone check above.
