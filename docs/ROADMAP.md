# ROADMAP

Two games, built in milestones. Every milestone ends with a verified commit pushed to `main`, which publishes it; the owner opens `/preview/` on his phone and plays. Scripts judge everything a script can judge so that the owner's attention goes on feel and taste.

Order: foundation, three early answers, the night walk, then the open world.

| Id | Milestone | What the owner sees on the preview | The owner decides (gate) |
|---|---|---|---|
| Pre-flight | Owner's one-time set-up | The prototype at the site root | (`docs/KICKOFF.md`) |
| F1 | Site and ship loop | The preview page; two stub pages with a build id | Does the address work on your phone? |
| F2 | Engine core and test harness | A square you can move by touch in each stub | Nothing; continue |
| F3 | Render core and benchmark | A benchmark with frame rate on screen | Performance go or no-go; resolution cap |
| O0 | Open-world camera look-test | A grey-box street under three camera presets with sliders | The open world's camera |
| A0 | Art spike | The smoke test, the boy's side master, the puppet test, and an image-made against code-made rickshaw | The boy's look; rig or frames; background route |
| S1 | Movement feel | A grey boy in a test yard, with a tuning panel | "Movement approved" |
| S2 | Lantern, oil and the first spirit | A dark path that is already the core loop | Is the loop worth an hour? |
| S3 | Scenes as data; chapter 1 in grey-box | Chapter 1, three scenes, in flat colours | Is chapter 1 the right length and shape? |
| S4 | Art pipeline; chapter 1's art | Chapter 1 complete: the slice | Anchors, then the look on your phone |
| S5 | Boats; chapter 2 | The ghat and the first crossing | Do boats feel right? |
| S6 | Chapters 3, 4 and 5 | Each chapter as it lands | One look per chapter |
| S7 | Modes, sound and release | The finished night walk | Sign-off; link it from the root? |
| O1 | Movement feel | A rickshaw and a boat in a test yard | "Movement approved" |
| O2 | World and grey-box village | The village layout in flat colours | "Layout approved" |
| O3 | Top-down art | Contact sheets; the village at day, dusk, night | Anchors, then each category |
| O4 | Living world | A village that follows the clock | Does it read as alive? |
| O5 | Work and money | A full working day | Is the day fair and worth repeating? |
| O6 | Night and story | The open-world slice | Sign-off |
| Islands | One card at a time | | Order of the backlog |

Rules for every milestone:

- One milestone per fresh session (long ones may take a few). Read `docs/STATUS.md`, then the milestone's plan in `docs/plans/`. The foundation plan is written; for later milestones the agent writes the plan first, from the entry below, to the convention in `docs/plans/PLANS.md`.
- Done means: `npm run verify` green; the acceptance list ticked with evidence; the ship loop in `docs/SHIPPING.md` completed (pushed, and live or reported); a preview note telling the owner what to try; the plan and `docs/STATUS.md` current.
- Push more often than once per milestone when there is something to see. Every push must pass verify.
- At a gate, stop after pushing. The next milestone starts when the owner's decision is written in `docs/STATUS.md`. Milestones without a gate question that blocks (F2) continue straight on.
- Placeholder art drawn in code is correct until an asset is approved. Art never blocks code.
- Do not start work that belongs to a later milestone, even if it looks easy.
- Debug scenes are reached by query, for example `/scroller/?scene=yard`, and linked from the preview note.

---

## Foundation

Plan for F1 to F3: `docs/plans/foundation.md`.

### F1: Site and ship loop

**Purpose.** Prove the whole path from a commit to the owner's phone before any game code exists.

**Exists at the end.** The Vite project in `games/` with two stub entries that each draw one three.js quad and show the build id. `tools/verify.mjs`, first version (type-check, layers, legacy, build, site). No workflow file in the repository (pre-flight removes the old one; this milestone confirms it). The first push made through the ship loop, and the result confirmed live.

**Machine checks.** Verify green from a clean clone. `check:site` green. `deploy:wait` reports the pushed build live, or `docs/STATUS.md` says why it could not check.

**Owner.** Open `/preview/` on your phone. The prototype is still at the site root and plays as before; the two stubs open and show the same build id as the preview page.

### F2: Engine core and test harness

**Exists at the end.** `engine/core`: fixed-step accumulator, seeded generator, hashing, commands, events. `engine/platform`: frame loop with interpolation and pause-when-hidden, the input map (keyboard, touch, gamepad), the test hook. Unit, property and replay tests; the tripwire test. The Playwright smoke run with software WebGL, proven on the owner's Windows machine. Verify complete except the steps that need later milestones.

**Machine checks.** A 600-tick replay gives the same hash three runs in a row. The tripwire test passes. The smoke test asserts the renderer string, the ready flag and a state change after scripted input, and saves screenshots. Bundle check: zod is absent from runtime bundles.

**Owner.** Optional: each stub now has a square that follows your thumb.

### F3: Render core and benchmark

**Exists at the end.** `engine/render`: canvas sizing in device pixels with caps, the instanced sprite batch in its four modes, the light buffer and composite, quality tiers with a boot probe. A benchmark scene in each entry (`?scene=bench`): sprite count, light count, resolution cap and tier as on-screen controls; frame time, draw calls and canvas size on screen.

**Machine checks.** Draw calls and triangles asserted against budgets at the target load (night walk: 400 sprites, 24 lights; open world: 2,000 sprites, 80 lights). Sprite-batch pixel test: a known sprite lands on the expected device pixels at 1x, 2x and 2.75x. Frame times are logged, not asserted (headless rendering is software).

**Gate F3 (owner).** Open both benchmarks on your phone. If each holds 30 frames a second or better at the target load, performance is a go. Note the frame rate at the 1,080 and 720 caps; that sets the default.

---

## Three early answers

### O0: Open-world camera look-test

**Purpose.** The open world was the original goal and its camera decides its whole art plan, so the choice is made now, before the night walk, at almost no cost.

**Exists at the end.** `/openworld/?scene=look`: a grey-box street of blocks at real heights with a few code-drawn vehicles and people, camera presets (straight down, leaning, orthographic isometric) and sliders for field of view, height, tilt and building-height scale.

**Gate O0 (owner).** Flip between the presets on your phone and laptop. Pick the camera you want to live with, and say so. The isometric preset is there so the choice is made with open eyes: choosing it means every vehicle and person needs five to eight drawn directions (`docs/ARCHITECTURE.md`, ADR-001).

### A0: Art spike

**Purpose.** The first real images through the finished pipeline. Settle what the image tool returns today, how the boy is animated, and whether code-made assets are worth a place, with about ten images and one small model.

**Exists at the end.** `node tools/art/run.mjs selftest` passing on this machine (the first run on Windows and Node 24). The smoke test from `docs/ART_BIBLE.md` section 3, step 1, run with `smoke`: its printed numbers and verdict in the plan, and `prompt.backgroundRoute` set. The boy's side master. The parts spike from `docs/scroller/ART.md` section 4, with its measured result. One cycle rickshaw both ways: generated from the side, and written once as a code-made module baked from the side and from above, on one contact sheet (the view from above is where code is strongest, and it costs one more bake). All of it on the preview page. Decisions recorded: rig (route 1, 2 or 3) or frames.

**Machine checks.** `selftest` passes. Every smoke image is measured, not judged by eye. The spike's numbers (scale spread, joint test) are recorded. The code-made rickshaw passes every bake check.

**Gate A0 (owner).** Approve or send back the boy's side master. Read the spike's verdict: if the pieces rebuild the boy cleanly, S2 builds the rig; if not, S2 uses frames. Look at the two rickshaws side by side and say whether code-made assets are worth trying for hard-surface categories at S4 and O3.

---

## The night walk

Design: `docs/scroller/DESIGN.md`. Art: `docs/scroller/ART.md`.

### S1: Movement feel

**Purpose.** Make walking and jumping feel right on a phone before there is anything to walk through.

**Exists at the end.** Solids and actors collision with one-way platforms, a moving solid and step-up. The movement function driven by `feel.json`. The camera. Touch controls (slide zone, tap to jump, the action button) and the classic-buttons option; keyboard and gamepad. A tuning panel that edits feel values live and exports them. A test yard (`?scene=yard`): steps, gaps at the level-rule limits, one-way platforms, a moving platform.

**Machine checks.** Jump height, time to apex, reach and stopping distance equal the constants derived from `feel.json`, at 30, 60 and 120 rendered frames a second. Coyote, buffer, variable height and corner correction each have a test. Property tests: the boy never ends a tick inside a solid; a rider stays on a moving solid. Replay hashes stable.

**Gate S1 (owner).** Five minutes in the yard on your phone. Judge starting, stopping, turning, the tap hop and the full jump, the gaps you can and cannot clear, and whether the camera ever fights you. Try both control schemes. Tune with the panel, export, and say "movement approved".

### S2: Lantern, oil and the first spirit

**Exists at the end.** Night through the light buffer: the lantern's radius follows oil. Oil, cans, lamps as checkpoints and safe pools, lighting a lamp. The swing with its timings and feedback. The drifter, with its sound before sight. Out-of-oil and water returns. The boy animated as the A0 decision says (rig runtime with code-drawn parts, or frames with placeholders). The HUD shell: action button with oil gauge, pause, settings, Bangla and English. The audio pipeline (`games/tools/audio/`, `docs/AUDIO.md` section 4) with its self-test, the mixer, and the first real sounds from open-licensed libraries (lantern handle, swing, the drifter's hum, crickets, a lamp lighting), each catalogued with its licence. A dark test path (`?scene=path`) with all of it.

**Machine checks.** Scenario tests: touch takes 25 oil and grants safety; empty oil wakes at the last lit lamp with 50; water returns to the last safe ground at no cost; no drifter enters lamp light; the swing banishes inside its region and not outside. Every string has both languages. Draw calls within budget. Audio `validate` passes: every shipped sound has a manifest row with an allowed licence.

**Gate S2 (owner).** Walk the dark path twice. Is the lantern enough of a game: do you read the drifter before it reaches you, does losing oil feel fair, do lamps feel like relief?

### S3: Scenes as data; chapter 1 in grey-box

**Exists at the end.** Chunk and scene JSON with schemas. The in-game editor (place, drag, export). The scene lint and the completability bot in verify. Errands and carried items for chapter 1. The three goals, fireflies, a memory per scene, the scene card. The first save system (progress, settings, export and import). Chapter 1's three scenes, complete in placeholder art, following the four beats. A scene select for testing.

**Machine checks.** Lint and bot pass on every scene: every lamp and exit reachable; no gap over 90 or step over 60; a lamp at least every 600 units and before every spirit; the dread budget; neighbours agree on height. A bot completes each scene with all three goals. Save round-trip preserves the world hash; a golden save loads.

**Gate S3 (owner).** Play chapter 1 end to end, about ten to fifteen minutes. Use the editor to move anything that is in the wrong place. Is each scene the right length? Does the errand give a reason to walk?

### S4: Art pipeline; chapter 1's art

**Exists at the end.** The pipeline (already built) wired into verify (`validate`). Approved anchors. The boy (rig parts or frames), the drifter, the ground and platform kit, chapter 1's backdrops, props, lamps, pickups and people, swapped in by id. Water. Chapter 1's sounds. Music batch nw-1 in Suno (the night walk's title theme and chapter 1, `docs/AUDIO.md` section 2): four takes each, then the kept takes downloaded and looped. Chapter 1 at night in final art and sound: the slice.

**Machine checks.** Asset validation passes for every approved id (`docs/ART_BIBLE.md` section 4). Atlas pages and first-load transfer within budget. Screenshots of each scene saved.

**Gate S4 (owner), in two parts.** First approve the anchors by eye on the preview page; nothing else is generated until you do. Then approve each batch's contact sheet, sending back any id you dislike, and, for the hard-surface categories in `docs/scroller/ART.md` section 9 if A0 said they are worth trying, choose painted or code-made from the side-by-side sheet. Final look: chapter 1 on your phone. Are the edges clean, does anything shimmer when it scrolls, does the boy's run hold its size and footing? This is the go or no-go on the look for both games. Also: listen to the four takes of each music cue (links in the preview note) and say which to keep, if any; that answer decides whether the other cues keep their wording.

### S5: Boats; chapter 2

**Exists at the end.** Boats as moving ground that the move input poles; the current; stepping off with the action button; the camera's boat framing. The false light and its tells. The raised lantern (chapter 2's reward) and the first upgrade. The ghat's art and chapter 2's three scenes. Chapter 2's sounds; music batch nw-2 started with the chapter 2 cue.

**Machine checks.** Boat scenarios: the rider is carried, cannot be crushed, steps off only at a bank. A false light casts no light on ground or water; walking to it ends in the water return. Lint and bot pass with boats. A bot completes chapter 2.

**Gate S5 (owner).** Cross the river. Is the boat a rest, not a chore? Can you tell a false lamp from a true one without being told?

### S6: Chapters 3, 4 and 5

One chapter per push: its spirit, its traversal, its art, its three scenes. The fish thief with the hilsa errand and wading; the besho bhoot, the high paths, the rope swing and the headless walker; the caller, the van ride and dawn. The remaining upgrades, the bonus scenes and the closing scene. Each chapter's sounds and its music cue from batch nw-2.

**Machine checks.** One rule test per spirit (the lantern's light keeps the thief from a fish set down in it; jumping the laid bamboo springs it; turning before the third call starts the chase; swinging at the headless walker does nothing). Lint and bot on every scene. A full-game replay from a new save to dawn.

**Gate S6 (owner).** One look per chapter as it lands. Does each new spirit teach itself where it cannot hurt?

### S7: Modes, sound and release

**Exists at the end.** Calm, Story and Dark. The audio pass: levels and loops tuned on the phone, music batch nw-3 (the dawn ending), the credits list generated from the audio manifest. Title, onboarding by the ground, notebook, photo pause, credits (with every CC-BY sound) and the AI disclosure for art and music. Left-handed mirror, button scale, haptics, reduce motion. A performance pass on the owner's phone. Links to the prototype and to the open world's page.

**Machine checks.** Full verify on the release build. Budgets met. Calm mode: oil never falls below 25 from a touch. Every string in both languages.

**Gate S7 (owner).** Play from a new save to dawn. Have a Bangladeshi reader check the spirit text and all Bangla strings. Sign off, and decide whether the root README and landing page should mention the night walk (those are your files).

---

## The open world

Spec and design: `docs/openworld/SPEC.md`, `GAME_DESIGN.md`, `WORLD.md`, `ART.md`. The engine, the pipeline, the HUD shell, saves and the ship loop already exist; each milestone generalises shared code only where it must, with the night walk's tests guarding it.

### O1: Movement feel

**Purpose.** Make moving around fun before there is anywhere to go. The first GTA's handling had to be rewritten mid-development; do the hard part first.

**Exists at the end.** A test yard (`?scene=yard`) with a road loop, obstacles and a stretch of water. The player on foot, on a bicycle, on a cycle rickshaw and in a nouka, all through one handling function with per-class data. Enter and leave vehicles. Collisions that bump and spill, never explode. The speed-zoom camera with look-ahead, on the camera chosen at Gate O0. The bell. A tuning panel that edits `vehicles.json` live and exports it. A stress yard (60 vehicles) that shows sim step time.

**Machine checks.** Per-class bands: time to top speed, stopping distance, turning circle, with and without load. No tunnelling through walls at top speed. Replay hashes stable. An idle boat drifts downstream at the flow speed. Sim step time within budget with 60 vehicles.

**Gate O1 (owner).** Ten minutes in the yard on each of: foot, bicycle, rickshaw empty, rickshaw with a passenger, nouka across the current. Tune until each feels right, export, and say "movement approved". Read the sim step time in the stress yard on your phone: within budget confirms planck; over budget makes the Rapier 2D adapter the first task of the next session.

### O2: World and grey-box village

**Exists at the end.** The region format and bake step. The chunk mesher and streaming ring. Road, footpath and water graphs with route finding. Zone lookups. The debug map editor that edits features and exports the region file. The slice map from `docs/openworld/WORLD.md` section 3 in flat colours and simple blocks, walkable, rideable and rowable end to end. A basic radar.

**Machine checks.** Region schema validation. The bake is deterministic. Every named spot is reachable on its graph. A bot rides a rickshaw along the bandh from the west edge to the bazaar in 110 to 135 seconds. After three loops of the map, geometry, texture and collider counts return to their starting values. Chunk build under 8 ms, measured headless.

**Gate O2 (owner).** Walk every para, ride the bandh end to end, row to the char and back. Fix anything misplaced with the editor. Watch for stutter at speed on your phone. Say "layout approved".

### O3: Top-down art

**Exists at the end.** Everything in `docs/openworld/ART.md`, section 5, except card art: top-view anchors, then batches by category through the existing pipeline, swapped in by id; time-of-day ambient on the light buffer; day, dusk and night screenshots of the village.

**Machine checks.** Asset validation. Manifest complete. Pages and first-load transfer within budget.

**Gate O3 (owner), in two parts.** Approve the top-view anchors and choose painted or code-made for vehicles and hard-surface props from a side-by-side sheet (`docs/openworld/ART.md` section 6); then each category's contact sheet. Final look: the village at day, dusk and night on your phone.

### O4: Living world

**Exists at the end.** The clock and day parts. Zone density tables. Crowd and traffic spawn rings with on-rails and full-body tiers. Mixed traffic on strips with following distance and junction rules. About ten named people with schedules. Shops that open and close. Text barks. The HUD for the open world. The radar with a route line. Ambient audio by zone and day part, from open-licensed libraries (`docs/AUDIO.md`). The open-world title cue from music batch ow-1.

**Machine checks.** A ten-minute soak bot: entity counts and draw calls within budget, nothing stuck for more than 20 seconds, no leaks, sim step time within budget. Each named person is at the scheduled spot in each day part. A follower never hits a braking leader. Every string has both languages.

**Gate O4 (owner).** Stand at the tong through one full game day without touching anything, then ride the bandh at bhor, dupur and bikel. Can you tell the time from who is where? Does traffic feel like home without being unfair? Mark any bark that sounds wrong in Bangla.

### O5: Work and money

**Exists at the end.** Taka and the economy data. Gig templates and a generic runner for fare, delivery, ferry and load carrying, with haggling and passenger mood. The garage: rent, then buy. Nouka rent at the ghat. The first rungs of the vehicle ladder. The tea round. Standing per para. Trouble levels 1 and 2. Saves with migrations, autosave, three slots. The assist menu.

**Machine checks.** Content validation for every data file. A bot completes each gig template. A headless economy bot plays ten game days and lands inside the pacing targets in `docs/openworld/GAME_DESIGN.md` section 4. Save round-trip preserves the world hash; a golden save still loads after a migration. Trouble level 1 decays; level 2 does not.

**Gate O5 (owner).** Play one full game day from waking to dusk. Is the pay fair? Is anything a chore? Does the rented-to-owned climb feel like progress? Decide distribution targets now (this site only, or portals and stores too): that settles ratings, the bribery question and store disclosures.

### O6: Night and story

**Exists at the end.** Dusk as an event. The lantern, oil and courage. The swing. The drifter, the false light and the fish thief under the same rules as the night walk. Night gigs. Sleep. The Dolil chain through inkjs with card art. A title screen that links to the prototype and the night walk, onboarding in the first five minutes, credits (with every CC-BY sound) and the AI disclosure for art and music. The open-world night cue from music batch ow-1.

**Machine checks.** A mission bot completes the chain. Each spirit's rule has a test. Night screenshots saved. Full verify on the release build. Budgets met.

**Gate O6 (owner).** Play from a new save to the end of the chain, including one whole night. Have a Bangladeshi reader check the folklore text and all Bangla strings. Sign off the slice.

---

## Islands

One card per session, after a game's slice. Each card names its data, its systems, its art ids and its acceptance checks, and can be removed without breaking the rest. This is the single list; other documents point here.

Night walk: an endless night walk that shuffles tested chunks under the dread budget; a sixth chapter on the char with the unlit-mover spirit (needs the owner's name for it, or his veto); an installable offline build; real rickshaw-panel art in the notebook.

Open world, suggested order:

1. Haat trading and haat day in the village; trade goods.
2. Zone B in full: the haat town, battery rickshaws, the bus stand coming alive.
3. Monsoon: the flood state, boat routes over the fields, rain.
4. Fishing, with the seasonal ban as a choice.
5. CNG and motorbike, courier gigs, trouble levels 3 and 4.
6. Civic groups, and the feature phone as a gig giver.
7. Home upgrades; vehicle paint, bell and hood designs.
8. Mobile-money wallet and sending money home.
9. More spirits, one per card: besho bhoot, nishi, brahmodoitto, mamdo bhoot.
10. Rush-hour runs, and things found by exploring (tokens, lost items to return).
11. Bus and conductor gigs; a sound identity per vehicle class; radio.
12. Zone C, the river port and brick kilns; the engine boat and the launch.
13. Zone D, a slice of the capital.
14. Festivals and village events; pastimes (kites, carrom, field cricket).
15. Fog and storms; offline play as an installable app.
