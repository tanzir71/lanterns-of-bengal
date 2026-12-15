# PLANS: how milestone plans are written and kept

Every milestone in `docs/ROADMAP.md` is driven by one living plan file in this folder, an ExecPlan: a self-contained document that takes the milestone from design to working, verified, published behaviour. The plan is the source of truth for what is being built and where the work stands. A new session must be able to resume from the plan and `docs/STATUS.md` alone.

File name: `<id>-short-name.md` in lower case, for example `s1-movement.md` (the three foundation milestones share `foundation.md`). When a milestone closes, leave its plan in place as the record.

## When you start a milestone

1. Read `docs/STATUS.md`, the milestone's entry in `docs/ROADMAP.md`, and the docs that entry points to.
2. If the plan file does not exist, write it first, to the shape below, before any code. Keep it to a few pages. Do not pad it with general advice.
3. Work one step at a time. After each: run `npm run verify`, look at the game, tick the acceptance items with evidence, update Progress, and, when the owner would see something new, run the ship loop in `docs/SHIPPING.md`. (F1 builds verify itself, so the foundation plan names the checks for its first steps.)

## Shape of a plan

**Purpose.** Two or three sentences: what a player or the owner can do after this milestone that they could not do before.

**Context and orientation.** What already exists that this milestone builds on, with file paths. Define any term a newcomer would not know, or point to the glossary in `docs/PROJECT.md`.

**Steps.** In order. Each step is a short paragraph, not a task list: its scope, what newly exists at the end, the commands to run, and the acceptance to expect. Each must be independently verifiable, leave the repository in a working state, and say whether it ends in a push. Label risky experiments as spikes and state how the result decides what happens next.

**Acceptance checklist.** Observable behaviour, each item with the exact command, test name or screenshot that proves it. Write "the rickshaw stops from top speed within 4 to 6 metres (test `vehicles.bands`)", not "braking is implemented".

**Owner's gate.** A short playtest script written for a designer holding a phone: which link on the preview page to open, what to do, what to judge, what to say when satisfied. Copy and refine the one in the roadmap, and put its short form in `games/preview-notes.json`.

**Out of scope.** What this milestone deliberately does not do.

**Interfaces and dependencies.** Contracts this milestone creates or relies on, with names and file paths. Say which code goes into `src/engine/` and why both games can use it unchanged. No new npm dependency without the owner's approval.

Then four living sections, updated as you work:

**Progress.** A checklist of steps, with a date and time at every stopping point and the commit and build id of every push. This is the only place checklists are used for tracking.

**Decision Log.** Each decision that was not already fixed in `docs/ARCHITECTURE.md`: what, why, date. If a decision contradicts a doc, say so here and raise it in `docs/STATUS.md`.

**Surprises and discoveries.** Anything unexpected, with short evidence (an error line, a measurement, a screenshot path).

**Outcomes and retrospective.** Written when the milestone closes: what shipped, what was cut, what the next milestone should know, and any rule worth adding to `AGENTS.md`.

And one more, kept honest:

**Unverified.** Anything you could not check (for example: touch controls on a real phone, live audio, fun). The owner's gate covers these.

## Rules

- Self-contained: someone with only the repository and the plan can continue the work.
- Living: when reality diverges from the plan, change the plan in the same commit and note why at the bottom.
- Behaviour over code: the goal is something that demonstrably works, not code that matches a description.
- Additive first: add the new path and its tests, switch over, then remove the old path, keeping verify green throughout.
- Stop and fix: a red verify is the next task. Nothing is pushed on a red verify.
- Safe to repeat: scripts and steps can be rerun without damage; say how to recover from a half-finished step.
- Small files, small diffs: split before 400 lines; one concern per commit.
- When a bug is found by looking at the running game, save it as a replayable test before fixing it.
