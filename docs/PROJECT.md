# PROJECT

What this repository is building, the limits that hold for all of it, and the words used. Changing a hard constraint or a guardrail needs the owner's approval recorded in `docs/STATUS.md`.

## 1. Three games, one world

| | What | Where it lives | Where it is published | State |
|---|---|---|---|---|
| The prototype | A Canvas 2D side-scroller: a boy with a hurricane lantern, country boats, ghosts, a village at night | The repository root: `index.html`, `style.css`, `game.js`, `assets/` | `/` (the site root) | Frozen. Never edited. |
| The night walk | The prototype rebuilt as a proper side-scroller for phones: tuned movement, touch controls, the lantern as the whole system, spirits with rules, clean art | `games/src/scroller/`, `games/scroller/index.html` | `/scroller/` | Built first |
| The open world | A top-down, GTA 1/2-style open world in the same village years later: everyday work by day, lantern-lit folklore by night | `games/src/openworld/`, `games/openworld/index.html` | `/openworld/` | Built second |

All three are set in the same fictional river village, Jonakipur. The night walk is the boy's childhood at night, seen from the side. The open world is the same place by day, seen from above, with the boy grown. They share a palette, items, people and the rules of the spirits.

The two new games are one Vite project in `games/` and share an engine (`games/src/engine/`): the frame loop, seeded randomness, input, audio, saves, the Bangla and English interface, the sprite batch, the light buffer, the art pipeline, the test hook and one verify command. The night walk is built first because it is smaller: it proves the engine, the art pipeline and phone performance before the larger game depends on them.

Design documents: `docs/scroller/DESIGN.md` and `docs/scroller/ART.md`; `docs/openworld/SPEC.md`, `GAME_DESIGN.md`, `WORLD.md` and `ART.md`.

## 2. How it is built and shown

An AI coding agent (Codex) builds in milestones (`docs/ROADMAP.md`). Each milestone ends with a verified commit pushed to `main`. There is no CI and no GitHub Actions: the built games are committed into generated folders at the repository root, GitHub Pages serves that root from the branch, and so every push is the deploy. The owner reviews on his phone from `/preview/`, a page that shows which build is published and what to try (`docs/SHIPPING.md`). The repository is public; so is everything committed to it.

## 3. Hard constraints for both new games

### Platform and delivery

- Static files only. No server code, no accounts, no analytics, no advertisements. Hosts: GitHub Pages (deploy from branch, no workflow), and an Apache shared host as a second home.
- Published under subpaths. The build must work from any base path.
- The prototype keeps its URLs (`index.html`, `style.css`, `game.js`, `assets/**`) and its files unchanged. A check enforces this in every verify, in the pre-push hook, and against the live site after each deploy.
- Current Chrome, Edge, Safari and Firefox on desktop, and Chrome on Android. WebGL 2 is required; WebGPU is not used.
- Input: touch first, then keyboard and gamepad. Every action reachable on all three.
- Languages: Bangla and English, switchable at any time, both complete. All readable text is laid out by the browser.
- No service worker during milestone development; it would serve stale builds to the phone.

### Performance budgets

Targets until milestone F3 replaces them with measurements on the owner's devices.

| Budget | Phone tier (mid-range Android) | Laptop tier (integrated GPU, 1080p) |
|---|---|---|
| Frame rate | 30 fps floor, 60 target | 60 fps |
| Draw calls per frame | 60 or fewer | 100 or fewer |
| Triangles in view | 150,000 or fewer | 400,000 or fewer |
| Canvas height in device pixels | 1,080 or fewer (720 in a performance setting) | same |
| Full-screen passes | 1 (light composite) | 2 (optional bloom) |
| Texture pages in memory | 3 pages of 2048 px or fewer | same |
| Simulation step, average | 6 ms or less per frame | 3 ms or less |

- First load to playable: 5 MB transferred or less per game, excluding streamed music. JavaScript 600 kB gzipped or less per game.
- No hitch over 50 ms during normal play after the loading screen.

### Simulation

- Fixed step, rendering interpolated: 120 Hz for the night walk, 60 Hz for the open world. Deterministic on one machine given the same seed and command stream.
- Each game's simulation runs in Node without a browser; every rule that can be tested headless is.

### Saves

- Autosave is free and frequent. No lives, no pay-to-save, no restarts of long stretches.
- Versioned save schema with migrations, and export and import as a file from the first save system. Each game has its own storage names; neither touches the prototype's.

## 4. Content guardrails

- A fictional region, invented place names, invented institutions. No real parties, leaders, slogans or dated events. Check invented names against real upazila and district names before release.
- No weapons, lethal combat or gore. No reward for harming people or animals. No drug, alcohol or gambling economy.
- Nothing that mocks, damages or loots religious buildings, clergy or worshippers. Mosque, temple, church and vihara appear as ordinary neighbours. No jinn or other beings of living religious belief; the night uses shared Bengali folk spirits only.
- Poor characters have names, goals and agency. Women appear as workers, traders, riders and decision-makers; female ghosts are stories of wronged women, not monsters to beat. Children are present as they are in life, never as targets or jokes.
- Festivals are lived community events with neutral names.
- Rickshaw art is a living, UNESCO-listed craft. Generated imitations must be disclosed and painters credited where a real style is referenced; commissioning real panels is the recommended route if a game ships commercially (owner's decision).
- All generated art and music is disclosed as AI-generated wherever a store or portal asks. Music comes from Suno on a paid plan; sound effects only from open licences (CC0, or CC-BY credited in the game) (`docs/AUDIO.md`).
- A Bangladeshi reader reviews folklore text and all Bangla strings before any public release milestone.
- No manipulative retention: no energy timers, loot boxes, daily-reward streaks or advertisements.

## 5. Glossary

Working names are placeholders for the owner to replace. Romanisation is pronunciation-based without diacritics.

| Term | Meaning |
|---|---|
| Prototype, legacy | The Canvas 2D game at the repository root. Frozen. |
| Night walk, scroller | The upgraded side-scroller. |
| Open world | The top-down game. |
| Engine | Code shared by both new games, in `games/src/engine/`. |
| Milestone | One unit of work that ends in a verified push to `main`. Ids: F (foundation), S (scroller), O (open world). |
| Gate | A milestone the owner must sign off before work continues. |
| Preview | The page at `/preview/` on the published site. |
| Slice | A game's first complete, releasable portion. |
| Island | A self-contained feature card added after a slice. |
| Tick | One fixed simulation step. |
| Command | One input for one tick; the only way input enters a simulation. |
| Unit | The night walk's world measure: 540 units is the view height; 80 units is a metre. |
| Scene, chunk | A night-walk level of three to five minutes, and the reusable piece it is assembled from. |
| Cell, chunk (open world) | A 2 m square of the world grid, and 32 by 32 of them. |
| Light buffer | The low-resolution render target that holds all lights and darkens or lights the unlit art. |
| Rig | The boy's cut-out skeleton: parts animated by code. |
| Test hook | `window.__lob`, the test-only API used by automated checks. |
| Anchor | An owner-approved reference image that fixes the art style. |
| Lamp | In the night walk, a fixed light that is a checkpoint and a safe pool. |
| Oil | In the night walk, the lantern's fuel: light, sight and health in one number. |
| Para | A neighbourhood or hamlet. |
| Tong | A roadside tea stall. |
| Ghat | A river landing. |
| Char | A river island of silt, reachable only by boat. |
| Beel | A low marsh that fills in the monsoon. |
| Bandh | A raised embankment that carries the village road. |
| Nouka | A country boat. |
| Bhoot | A ghost or spirit; kinds and their rules are in the design documents. |
| Taka, standing, trouble, gig | Open-world systems, defined in `docs/openworld/GAME_DESIGN.md`. |
