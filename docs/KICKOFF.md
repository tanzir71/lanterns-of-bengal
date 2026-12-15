# KICKOFF

For the owner. How to set up once, what to paste into Codex for each milestone, and what to do when a build lands on your phone. Everything Codex needs is in `AGENTS.md` and `docs/`; this page is the only one written for you.

## What you have

| File or folder | What it is |
|---|---|
| `AGENTS.md` | The short rulebook Codex loads every session |
| `docs/PROJECT.md` | The three games, shared limits, guardrails, glossary |
| `docs/ROADMAP.md` | Every milestone, its checks and what you decide |
| `docs/SHIPPING.md` | How a commit reaches your phone, with no GitHub Actions |
| `docs/ARCHITECTURE.md` | Pinned stack, layout, contracts, decisions already made |
| `docs/scroller/` | The night walk: design and art |
| `docs/openworld/` | The open world: spec, design, world, art |
| `docs/ART_BIBLE.md` | The shared look and the image pipeline |
| `docs/AUDIO.md` | Music from Suno, sound effects from open libraries, both through Codex's built-in browser |
| `docs/plans/` | The plan convention and the foundation plan |
| `docs/STATUS.md` | The ledger: where things stand, your decisions, open questions |
| `docs/RISKS.md` | What could go wrong and which milestone settles it |
| `docs/codex/git-milestones.rules` | A draft Codex rules file that lets it commit and push by itself |
| `docs/research/` | The two research reports behind all of this |
| `.agents/skills/` | Five Codex skills: shipping, the verify loop, making art, Suno music, sound effects |
| `games/audio-src/music/` | The Suno cue sheet for both games and the run ledger |
| `.codex/git-hooks/` | The pre-push guard and the files it pins: the check scripts, the art pipeline and its thresholds |
| `games/` | The project folder for both games: pinned dependencies, the finished check and site scripts, and the finished art pipeline (`games/tools/art/`, with its own README). Codex builds the rest. |

Nothing in the old game was changed. `index.html`, `style.css`, `game.js` and `assets/` are exactly as they were.

## Pre-flight (once, about twenty minutes)

**1. Turn on GitHub Pages from the branch.** On GitHub: Settings > Pages > Build and deployment > Source: **Deploy from a branch**; Branch: **main**, folder **/ (root)**; Save. No workflow file is involved. (GitHub lists its own "pages build and deployment" entry under the Actions tab each time it publishes the branch. That is GitHub doing the publishing, not a workflow in this repository, and there is nothing to maintain; leave the repository's Actions setting as it is so that step can run.)

**2. Protect `main` from rewrites.** Settings > Rules > Rulesets > New branch ruleset. Name it "main is append-only"; Enforcement: Active; Target: the default branch; tick **Restrict deletions** and **Block force pushes** only. Do not tick "Require a pull request" or "Require status checks": both would block direct pushes.

**3. Install the tools.** You need Node 24 or later (`node --version`). In PowerShell, from the repository folder:

    cd games
    npm ci
    npx playwright install chromium

Codex's sandbox has no network by default, which is why you do this and not the agent.

**4. Check the old game and build the first preview page.** Still in `games`:

    npm run check:legacy
    npm run build:site

The first prints `check:legacy OK`. The second writes `preview/` and `version.json` at the repository root (no games yet).

**5. Remove the old workflow and turn on the push guard.** From the repository root:

    cd ..
    git rm .github/workflows/pages.yml
    git config core.hooksPath .codex/git-hooks

The old workflow would fail on every push now that Pages publishes from the branch. The hook stops any push that changes the old game, leaves work uncommitted or ships a site that does not match its source. It lives in `.codex/`, which Codex's sandbox cannot write, and it refuses any push that changes a file pinned in `.codex/git-hooks/guards.txt` (the three check scripts it runs, the art pipeline, its thresholds and its prompt blocks) until you accept the change. You can always push past it yourself with `git push --no-verify origin main`.

**6. Let Codex commit and push by itself.**

    mkdir .codex\rules
    copy docs\codex\git-milestones.rules .codex\rules\git-milestones.rules
    codex execpolicy check --pretty --rules .codex\rules\git-milestones.rules -- git push origin main

The answer should be `allow`. Then try `-- git push --force origin main`; the answer should be `forbidden`. If Codex reports a syntax error, its rules format has changed: delete the copied file and use the fallback below. Read the draft before you copy it; it is short.

Fallback if you would rather not, or it does not work: leave the rules file out. Codex will then ask you to approve each commit and push, or will stop with "committed, not pushed", and you run `git push origin main` yourself.

**7. Make the first push.**

    git add AGENTS.md docs .agents .codex games preview version.json
    git update-index --chmod=+x .codex/git-hooks/pre-push
    git status --short
    git commit -m "Add the two-game handover and the preview page"
    git push origin main

A minute or two later, open on your phone and bookmark:

    https://tanzir71.github.io/lanterns-of-bengal/preview/

The old game is at `https://tanzir71.github.io/lanterns-of-bengal/`. If your Pages address is different, put it in `games/site.config.json`.

**8. Open the repository root in Codex**, on `main`. In a throwaway first message ask: "List the instruction files and skills you loaded." You should see `AGENTS.md` and the skills `lob-ship`, `lob-verify-loop`, `lob-art-forge`, `lob-suno-music` and `lob-sfx`. Use the Codex desktop app: its built-in browser, which the music and sound work needs, is not in the CLI or the IDE extension. If Windows warns that the folder is writable by everyone, tighten the folder's permissions before going on.

Optional: `git tag legacy-v1 15d13fcf88537b19602f14fdaf0f0ba857135ec6` and `git push origin legacy-v1` give the frozen game a name.

Use Codex's current default model. The foundation milestones and S1 set everything else up and are worth a higher reasoning setting if your plan allows it.

## Before sound work (by milestone S2)

Codex fetches music and sound effects itself in the desktop app's built-in browser (`docs/AUDIO.md`). It needs four things from you, once:

1. **Install FFmpeg**, which the audio pipeline calls: `winget install Gyan.FFmpeg` in PowerShell, then open a new window and check `ffmpeg -version`.
2. **Let the browser download** from kenney.nl, opengameart.org and freesound.org (by S2) and suno.com (by S4): Codex desktop, Settings > Browser > Agent permissions. Downloads land in your Downloads folder unless you change it there.
3. **Sign in yourself** in the built-in browser: Freesound (a free account; needed to download original files) and Suno. The browser keeps its own sign-ins, separate from your Chrome. Never type a password into the chat.
4. **Suno on a paid plan when the music is downloaded.** Since 3 September 2026, only songs downloaded on a paid plan (Pro: 20 downloads a month; Premier: 60) carry commercial rights, and those rights last after you cancel. The plan here needs nine downloads and about 180 credits for both games.

Music works like your album handovers: Codex types each cue into Suno, two Create clicks per cue into a workspace named `Lanterns of Bengal - <batch>`, and records every take in `games/audio-src/music/LEDGER.md`. The preview note lists the four takes of each cue; you listen in Suno and say which to keep. Only then does Codex download those takes. The first batch is a trial of two cues at S4.

## How a milestone runs

1. Start a new Codex session for each milestone. One long chat for the whole project is a known way to get worse results.
2. Paste the kickoff prompt (below). If your Codex has the `/goal` command, follow the prompt with `/goal` and the "Done when" sentence.
3. Let it work. It pushes when there is something to see, and again when the milestone is done. It stops at a gate or when it needs a decision only you can make; either way it writes that in `docs/STATUS.md`.
4. Open the preview page on your phone. It lists what is published and what to try.
5. Decide, and record it (prompt below, or write in `docs/STATUS.md` yourself and push).

## Kickoff prompts

**Foundation: F1, then F2, then F3** (one session each; replace F1)

    Read AGENTS.md, docs/STATUS.md and docs/plans/foundation.md.

    Goal: complete milestone F1 exactly as that plan defines it.

    Context: docs/ARCHITECTURE.md sections 1 to 6 and 14 to 16; docs/SHIPPING.md;
    docs/PROJECT.md section 3 for budgets. Dependencies are already installed in games/.

    Constraints: the frozen paths stay identical (npm run check:legacy). No GitHub Actions.
    No new dependencies. Stay inside this milestone's scope. Follow the decision boundaries
    in AGENTS.md.

    Done when: every item in the milestone's acceptance list is ticked with evidence,
    npm run verify exits 0, you have looked at the screenshots, the ship loop in
    docs/SHIPPING.md is complete (pushed to main, and live or reported), games/preview-notes.json
    tells me what to try on my phone, and the plan and docs/STATUS.md are up to date.

    Work autonomously. If something only I can decide blocks you, write it under Blockers
    in docs/STATUS.md, finish what is unblocked, push, and stop. End with: what changed,
    what you checked (commands and results), and what needs my eyes.

**Every later milestone** (replace ID and NAME; add the context line from the table)

    Read AGENTS.md, docs/STATUS.md and the ID entry in docs/ROADMAP.md.

    Goal: complete milestone ID (NAME). First write docs/plans/ID-NAME.md following
    docs/plans/PLANS.md, then build it step by step, pushing whenever there is something
    for me to see.

    Context: CONTEXT LINE. Read the previous milestone's Outcomes section.

    Constraints: the frozen paths stay identical. No GitHub Actions. No new dependencies
    without asking. Stay inside this milestone's scope. Follow the decision boundaries in
    AGENTS.md.

    Done when: every item in the plan's acceptance list is ticked with evidence,
    npm run verify exits 0, screenshots are saved and looked at, the ship loop is complete,
    the preview note says what to try, and the plan and docs/STATUS.md are up to date.

    Work autonomously. If something only I can decide blocks you, write it under Blockers
    in docs/STATUS.md, finish what is unblocked, push, and stop. End with: what changed,
    what you checked, and what needs my eyes at the gate.

| Id | Name | Context line |
|---|---|---|
| O0 | camera-look-test | docs/ARCHITECTURE.md sections 6 and 8 and ADR-001; docs/openworld/ART.md section 1 |
| A0 | art-spike | games/tools/art/README.md; docs/ART_BIBLE.md sections 1 to 4; docs/scroller/ART.md sections 1 to 4 and 9; the lob-art-forge skill |
| S1 | movement | docs/scroller/DESIGN.md sections 4 to 7; docs/ARCHITECTURE.md sections 5, 7 and 12 |
| S2 | lantern | docs/scroller/DESIGN.md sections 8, 9, 12 and 15; docs/ARCHITECTURE.md sections 6, 7, 10 and 11; docs/scroller/ART.md section 4; docs/AUDIO.md; the lob-sfx skill |
| S3 | scenes | docs/scroller/DESIGN.md sections 11, 13, 14 and 16; docs/ARCHITECTURE.md sections 7 and 13 |
| S4 | art | games/tools/art/README.md; docs/ART_BIBLE.md; docs/scroller/ART.md; the lob-art-forge skill; docs/ARCHITECTURE.md sections 6 and 9; docs/AUDIO.md sections 2 and 3; the lob-suno-music and lob-sfx skills |
| S5 | boats | docs/scroller/DESIGN.md sections 8, 9, 10 and 13; docs/scroller/ART.md sections 5 to 8; docs/AUDIO.md; the lob-suno-music and lob-sfx skills |
| S6 | chapters | docs/scroller/DESIGN.md sections 9, 11, 13 and 14; docs/scroller/ART.md sections 5 to 8; docs/AUDIO.md; the lob-suno-music and lob-sfx skills |
| S7 | release | docs/scroller/DESIGN.md sections 12, 14 and 15; docs/ARCHITECTURE.md sections 10 and 11; docs/PROJECT.md sections 3 and 4; docs/AUDIO.md sections 4 to 6 |
| O1 | movement | docs/openworld/GAME_DESIGN.md section 3; docs/ARCHITECTURE.md sections 5, 8 and 12 |
| O2 | world | docs/openworld/WORLD.md; docs/ARCHITECTURE.md sections 8 and 9 |
| O3 | art | games/tools/art/README.md; docs/ART_BIBLE.md; docs/openworld/ART.md; the lob-art-forge skill |
| O4 | living-world | docs/openworld/GAME_DESIGN.md sections 2 and 8; docs/openworld/WORLD.md sections 4, 5 and 7; docs/ARCHITECTURE.md sections 8, 10 and 11; docs/AUDIO.md; the lob-sfx and lob-suno-music skills |
| O5 | work-and-money | docs/openworld/GAME_DESIGN.md sections 4 to 7 and 11; docs/ARCHITECTURE.md section 13 |
| O6 | night-and-story | docs/openworld/GAME_DESIGN.md sections 9 to 11; docs/openworld/ART.md section 5 (card art); docs/AUDIO.md; the lob-suno-music skill |

**An island**

    Read AGENTS.md and docs/STATUS.md. Build this island as one self-contained card:
    ISLAND NAME from docs/ROADMAP.md. Write docs/plans/island-NAME.md first (purpose, data,
    systems, art ids, acceptance checks, how to remove it), then build it. Same constraints
    and done-when as a milestone.

**Resume** (a session ended mid-milestone)

    Read AGENTS.md and docs/STATUS.md, then continue the current plan from its Progress
    section. Same constraints and done-when as the plan.

**Record a gate decision**

    Record these decisions in docs/STATUS.md under Decisions with today's date, update the
    Open decisions table, close the milestone in the plan's Outcomes section, and push: ...

**Undo a milestone you do not want**

    Revert commit COMMIT with git revert, rebuild the site, and push, following
    docs/SHIPPING.md section 3. Record why in docs/STATUS.md.

## When a build lands

1. Open the preview page. Check the build id at the top against Codex's closing summary. If the page says a newer build is published, reload.
2. Do what the newest note says to try, then the milestone's gate in `docs/ROADMAP.md`. Play on your phone first; it is the device that matters.
3. Read the "Unverified" list in the milestone's plan.
4. Decide. Anything you did not like becomes a short list at the top of the next session, or a rerun of the same milestone with that list.

To try unpushed work on your phone: in `games`, `npm run dev -- --host`, then open the address it prints on the same Wi-Fi.

The decisions that are yours alone: frame rate go or no-go (F3), the open world's camera (O0), the boy's look (A0), whether moving is fun (S1, O1), whether the lantern is enough of a game (S2), every piece of art (S4, O3), the folklore text and each release (S7, O6).

## The one decision to make early

You asked for an isometric, first or second generation GTA style. Those are two different cameras. GTA 1 and 2 looked straight down in perspective; their depth came from tall buildings sliding against the street. A true isometric view needs every vehicle and every person drawn from five to eight directions, which image generators do not keep consistent, and it fixes the camera forever. The plan therefore defaults to the GTA 1/2 camera with an optional slight lean, and milestone O0, straight after the foundation, builds a scene where you flip between straight down, leaning and isometric on your own phone before any art exists. Nothing else depends on that choice except the open world's art list.

## If something goes wrong

| What you see | What to do |
|---|---|
| The preview page is a 404 | Settings > Pages: the source must be "Deploy from a branch", `main`, `/ (root)`. Wait two minutes after a push. |
| Your phone shows an old build | GitHub caches pages for about ten minutes. Open games from the preview page (its links carry a version), or reload it. |
| Codex says "committed, not pushed" | Run `git push origin main` yourself. If the hook refuses, it prints why. |
| The push is rejected as non-fast-forward | You pushed something Codex does not have. Tell Codex to fetch and fast-forward, or run `git pull --ff-only` yourself. Never force. |
| The hook says the site is stale | In `games`: `npm run build:site`, then add the generated paths and commit. |
| The hook says a file is not the pinned version | Codex changed a check script, the art pipeline, its thresholds or its prompt blocks. Read the change (`git log -p -- <path>`). If you accept it, paste the line the hook printed into `.codex/git-hooks/guards.txt`, commit and push. If not, `git revert` that commit. A threshold made looser needs a measured reason. |
| The hook says there are uncommitted changes | Something under `games/` or the built site was edited after the last commit. Commit it or discard it, then push. |
| `deploy:wait` says the live prototype differs | A change to the old game reached the site. Stop Codex, `git revert` the commit that touched it, push, and tell Codex what happened. |
| `check:legacy` fails | Something touched the old game. `git checkout 15d13fcf88537b19602f14fdaf0f0ba857135ec6 -- <path>` restores it. Tell Codex so it adds a note. |
| A milestone made things worse | Use the "undo a milestone" prompt. The site follows within minutes. |
| Verify is green for Codex but red for you | Paste your output into a new session with the resume prompt. Machine differences in headless WebGL are the usual cause; F2 records the working flags. |
| Codex cannot launch the headless browser in its sandbox | The foundation plan has a fallback order (F2). Approving that one command to run outside the sandbox is reasonable. |
| Codex asks to add a dependency | It should explain why in `docs/STATUS.md`. Approve only if the reason is concrete; you run the install. |
| Image allowance runs out during S4 or O3 | Continue next window, or allow the API-key route in Codex's image skill for bulk batches. |
| Codex says the art needs background removal (rembg) | That is the third and last transparency route. It needs Python 3.11 to 3.13, the rembg package and a BiRefNet model download, which you install; say no if the first two routes give clean edges. Never rembg's default model: its weights need a paid licence for commercial use, and the tools refuse it. |
| An art check fails again and again on the same asset | The pipeline is doing its job: the image has a real defect (a shadow, a three-quarter view, a cropped edge). Tell Codex to regenerate with the printed fix, or reject the id. Never accept a request to relax a threshold without a measured reason. |
| A contact sheet has a cell marked as a canary | Canaries are planted known-bad cells, about one in twenty, to keep reviews honest. Reject them like any other defect. |
| The image tool says it made an image but there is no file | A known silent failure of Codex's image tool. `ingest` refuses the missing file; Codex generates again. |
| Codex says the browser is not available | It is running in the CLI or the IDE extension. Open the repository in the Codex desktop app; the built-in browser is only there. |
| Codex stopped at a Suno or Freesound sign-in or a "verify you are human" screen | Expected. Sign in or pass the check yourself in the built-in browser, then tell Codex to resume. |
| You want a different take, or none of four | Say so in the preview reply or `docs/STATUS.md`. Codex can rerun a cue (two more Create clicks) or you can rewrite its prompt in `games/audio-src/music/cues.json` before it runs. |
| A sound you like has a non-commercial or share-alike licence | It cannot ship. Ask Codex for a CC0 or CC-BY alternative, or record your own and add it to the manifest as yours. |
| A game is technically fine but not fun | That is what gates are for. Write what felt wrong in plain words; rerun the milestone with that list. |

## Worth knowing

- The repository is public and its root is the website, so `docs/`, `AGENTS.md` and `games/` are readable at the Pages address too. Nothing secret goes in the repository. The large source images for art stay out of git (`games/art-src/masters/`), and so do the approved anchors that keep the look consistent: back that folder up yourself, for example to a private drive, after every art batch.
- The built games are committed (`scroller/`, `openworld/`, `_app/`, `preview/`, `version.json`). That is what makes a push a deploy without GitHub Actions. Do not edit those by hand.
- Once verify is proven on your machine, two Codex hooks are worth considering: one that refuses any patch touching the frozen paths, and one that reruns verify before Codex may stop. Check Codex's current hooks documentation before adding them; this handover ships no Codex configuration file other than the rules draft, because its keys change between releases.
