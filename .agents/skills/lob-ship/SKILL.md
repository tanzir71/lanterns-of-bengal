---
name: lob-ship
description: Publish verified work for the Lanterns of Bengal games - build the site into the repository root, commit, push to main and confirm it is live on GitHub Pages. Use at the end of every milestone, whenever the owner should see something new on his phone, and to roll back a bad push. There is no CI and no GitHub Actions.
---

# lob-ship

A push to `main` is the deploy: GitHub Pages serves the repository root from the branch, and the built games are committed there. The reference is `docs/SHIPPING.md`; this skill is the procedure.

## When to use

- A milestone, or a step the owner can see, has passed `npm run verify`.
- The owner recorded a decision in `docs/STATUS.md` and it should be on `main`.
- A pushed change must be undone.

Not for: unverified work, experiments, or anything on another branch. There are no other branches.

## Before you start

- `npm run verify` exited 0 in this session, after your last edit, and you looked at its screenshots.
- You have not pushed more than three times in the last hour (GitHub allows about ten branch builds an hour).

## The loop

Run each command by itself, as a plain command: no `&&`, no pipes, no variables, no quoting tricks. Git commands from the repository root; npm commands from `games/`.

1. **Preview note.** Append an entry to `games/preview-notes.json`: `id`, `title`, `try` (an instruction to a person holding a phone, ending in the question you need answered), `date`, and optionally `open` (a link into a published game such as `scroller/?scene=yard`).
2. **Build the site.** `npm run build:site`, then `npm run check:site`. Both must pass. Never edit `scroller/`, `openworld/`, `_app/`, `preview/` or `version.json` at the repository root by hand.
3. **Stage by path.** `git add` each source path and doc you changed, then `git add -A -- scroller openworld _app preview version.json`. Never `git add .` or a bare `git add -A`.
4. **Check the stage.** `git status --short` and `git diff --cached --stat`. Nothing under the frozen paths, nothing under `.codex/`, no guard script, no secrets, no stray files. Nothing left unstaged under `games/` or the generated paths: the hook refuses a push with uncommitted changes there.
5. **Commit.** Write the message to `games/tmp/commit-msg.txt`: subject `<milestone id>: <what the owner can now see>`; body with what changed, what was checked (commands and results) and what needs the owner's eyes. Then `git commit -F games/tmp/commit-msg.txt`.
6. **Fast-forward only.** `git fetch origin`, then `git merge --ff-only origin/main`. If it fails, the owner has pushed something you do not have: stop and report.
7. **Push.** `git push origin main`, exactly that, with no extra flags.
8. **Confirm.** `npm run deploy:wait`. Exit 0: live, and the live prototype matches the baseline. Exit 2: still publishing; try once more after a few minutes. Exit 3: the site cannot be reached from here; say so and let the owner check. Exit 4: the live prototype differs from the baseline; stop everything and report.
9. **Record.** In `docs/STATUS.md`: milestone, commit, build id, time, "live" or "pushed, not confirmed live" or "committed, not pushed", and what needs the owner's eyes. In the plan: tick Progress with the same ids.

## When something refuses

| What happens | What to do |
|---|---|
| A commit or push asks for approval or is blocked by the sandbox | Do not look for another way in. Record "committed, not pushed" (or "not committed") in `docs/STATUS.md` and stop. The owner pushes. |
| The hook refuses: prototype differs | Restore the path from the baseline named in `AGENTS.md`, commit, push again. |
| The hook refuses: uncommitted changes | Commit them if they are verified work, otherwise put them aside. |
| The hook refuses: site is stale | `npm run build:site`, stage the generated paths, commit, push again. |
| The hook refuses: a pinned file is not the pinned version (a guard script, the art pipeline, its thresholds or prompt blocks) | Stop. Explain the change under Blockers in `docs/STATUS.md`. Only the owner updates `.codex/git-hooks/guards.txt`. |
| The push is rejected as non-fast-forward | Step 6 again. Never force. |

## Rolling back

`git revert <commit>` (a new commit), then `npm run build:site`, stage the generated paths, commit, push. Say why in `docs/STATUS.md`.

## Never

Force-push, `--no-verify`, rebase, amend, `reset --hard`, delete a branch or tag, create a tag, `git add --renormalize`, change git config or remotes, add a file under `.github/workflows/`, or edit anything under `.codex/`.

## Output

A commit on `origin/main` whose site matches its source, a preview note, and a `docs/STATUS.md` line that says what is live.
