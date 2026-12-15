#!/usr/bin/env node
// Legacy freeze check.
//
// The Canvas 2D prototype at the repository root must stay exactly as it was
// at the baseline commit. This script fails (exit code 1) if any frozen path
// differs from that commit (on disk, staged or committed), or if a new file
// has appeared inside a frozen folder. It needs only git and Node; it does not need `npm install`.
//
// Run from anywhere inside the repository:
//   node games/tools/check-legacy.mjs
// or, from games/:
//   npm run check:legacy
//
// The comparison is done by git, so Windows CRLF checkouts compare equal to
// the LF content stored in the commit (the repo uses `* text=auto`).

import { execFileSync } from 'node:child_process';

/** Commit that holds the prototype as it was before the open-world work began. */
const BASELINE = '15d13fcf88537b19602f14fdaf0f0ba857135ec6';

/** Optional tag the owner creates on that commit. Mismatch is reported. */
const TAG = 'legacy-v1';

/** Paths, relative to the repository root, that must not change. */
const FROZEN = [
  'index.html',
  'style.css',
  'game.js',
  'assets',
  '.htaccess',
  '.nojekyll',
  '.gitattributes',
];

function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  }).trim();
}

function fail(lines) {
  console.error('check:legacy FAILED');
  for (const line of lines) console.error('  ' + line);
  console.error('');
  console.error('The legacy prototype is frozen. Restore the paths above with:');
  console.error(`  git checkout ${BASELINE} -- <path>`);
  console.error('and put new work in games/ instead. To reuse legacy code or art,');
  console.error('copy it into games/ and change the copy.');
  process.exit(1);
}

let root;
try {
  root = git(['rev-parse', '--show-toplevel'], process.cwd());
} catch {
  fail(['Not inside a git repository, so the freeze cannot be checked.']);
}

try {
  git(['cat-file', '-e', `${BASELINE}^{commit}`], root);
} catch {
  fail([
    `Baseline commit ${BASELINE} is not in this clone.`,
    'A shallow clone hides it. Fetch full history (in CI: actions/checkout with fetch-depth: 0).',
  ]);
}

const problems = [];

// 1. Tracked content, three ways: the working tree, the staging area and the
//    last commit, each against the baseline. A change that was committed and
//    then masked by restoring the file on disk is still a change.
const comparisons = [
  { label: 'working tree', args: ['diff', '--name-status', BASELINE, '--', ...FROZEN] },
  { label: 'staged', args: ['diff', '--cached', '--name-status', BASELINE, '--', ...FROZEN] },
  { label: 'committed', args: ['diff', '--name-status', BASELINE, 'HEAD', '--', ...FROZEN] },
];
const seen = new Set();
for (const { label, args } of comparisons) {
  const diff = git(args, root);
  if (!diff) continue;
  for (const line of diff.split('\n')) {
    const entry = `changed (${label}): ${line.replace(/\t/g, '  ')}`;
    if (!seen.has(entry)) {
      seen.add(entry);
      problems.push(entry);
    }
  }
}

// 2. New files inside frozen folders, whether or not an ignore rule hides them.
//    Operating-system clutter is not a change to the prototype.
const OS_CLUTTER = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini']);
const strays = new Set();
for (const flags of [['--others', '--exclude-standard'], ['--others', '--ignored', '--exclude-standard']]) {
  const listed = git(['ls-files', ...flags, '--', ...FROZEN], root);
  if (!listed) continue;
  for (const line of listed.split('\n')) {
    const name = line.split('/').pop();
    if (!OS_CLUTTER.has(name)) strays.add(line);
  }
}
for (const line of strays) problems.push(`new file in a frozen folder: ${line}`);

// 3. Every frozen path must still exist in the baseline (guards against typos in FROZEN).
for (const path of FROZEN) {
  const listed = git(['ls-tree', '--name-only', BASELINE, '--', path], root);
  if (!listed) problems.push(`frozen path not found in baseline (edit FROZEN only with the owner's approval): ${path}`);
}

if (problems.length) fail(problems);

// Informational: the tag, when present, should point at the baseline.
let tagNote = `tag ${TAG} not created yet (optional)`;
try {
  const tagged = git(['rev-parse', '--verify', '--quiet', `${TAG}^{commit}`], root);
  tagNote = tagged === BASELINE ? `tag ${TAG} matches` : `WARNING: tag ${TAG} points at ${tagged.slice(0, 7)}, not the baseline`;
} catch {
  // tag missing: fine
}

console.log(`check:legacy OK  ${FROZEN.length} frozen paths identical to ${BASELINE.slice(0, 7)}  (${tagNote})`);
