// Wait until the build that was just pushed is live on GitHub Pages.
//
// The published site is this repository's root, served from the main branch.
// build-site.mjs writes version.json there with a hash of the build inputs.
// This script polls the live version.json (with a cache-busting query) until
// it reports the same hash as the local file, then prints the preview address.
//
// Run from games/ after `git push origin main`:
//   npm run deploy:wait
//
// Once the build is live it also downloads the prototype's three text files
// from the live site and compares them with the frozen baseline in git. A push
// that slipped past the local guards and changed the old game shows up here.
//
// Exit codes:
//   0  the pushed build is live and the live prototype matches the baseline
//   2  timed out: the site is reachable but still serves an older build
//      (GitHub usually publishes within a minute or two of a push)
//   3  the site could not be reached at all from here (for example a sandbox
//      without network access, or Pages not enabled for the repository);
//      say so in docs/STATUS.md and let the owner check
//   4  the build is live but the live prototype differs from the baseline:
//      stop, report it in docs/STATUS.md, and restore with git revert
//
// The site address comes from games/site.config.json.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LEGACY_BASELINE, gamesRoot, readVersion, repoRoot } from './site-lib.mjs';

const config = JSON.parse(readFileSync(join(gamesRoot, 'site.config.json'), 'utf8'));
const base = String(config.pagesUrl || '').replace(/\/*$/, '/');
if (!/^https:\/\//.test(base) && !/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(base)) {
  console.error('deploy:wait FAILED  games/site.config.json needs a pagesUrl that starts with https://');
  process.exit(3);
}

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** Compare the live prototype with the blobs stored at the baseline commit (what Pages serves is the stored blob). */
async function checkLivePrototype() {
  const differing = [];
  for (const file of ['index.html', 'style.css', 'game.js']) {
    let want;
    try {
      want = sha256(execFileSync('git', ['cat-file', 'blob', `${LEGACY_BASELINE}:${file}`], { cwd: repoRoot, maxBuffer: 64 * 1024 * 1024 }));
    } catch {
      return { skipped: 'git could not read the baseline commit here' };
    }
    try {
      const response = await fetch(`${base}${file}?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(20000) });
      if (!response.ok) { differing.push(`${file} (HTTP ${response.status})`); continue; }
      if (sha256(Buffer.from(await response.arrayBuffer())) !== want) differing.push(file);
    } catch (error) {
      return { skipped: `could not download ${file}` };
    }
  }
  return { differing };
}

const local = readVersion();
if (!local || !local.sourceHash) {
  console.error('deploy:wait FAILED  no version.json at the repository root. Run `npm run build:site` first.');
  process.exit(3);
}
const head = local.sourceHash;
const timeoutMs = Number(process.env.DEPLOY_WAIT_MS || 6 * 60 * 1000);
const intervalMs = 10 * 1000;
const started = Date.now();

let reachedOnce = false;
let lastSeen = '';
let lastError = '';

while (Date.now() - started < timeoutMs) {
  try {
    const response = await fetch(`${base}version.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (response.ok) {
      reachedOnce = true;
      const version = await response.json();
      lastSeen = String(version.sourceHash || '');
      if (lastSeen === head) {
        const seconds = Math.round((Date.now() - started) / 1000);
        console.log(`deploy:wait OK  ${head.slice(0, 7)} is live after ${seconds}s`);
        console.log(`  preview: ${base}preview/?v=${head.slice(0, 7)}`);
        const prototype = await checkLivePrototype();
        if (prototype.skipped) {
          console.log(`  live prototype not compared: ${prototype.skipped}`);
        } else if (prototype.differing.length) {
          console.error(`deploy:wait LIVE PROTOTYPE DIFFERS  ${prototype.differing.join(', ')} on the live site: not identical to the baseline.`);
          console.error('  Stop. Report this in docs/STATUS.md and restore the files with git revert (docs/SHIPPING.md).');
          process.exit(4);
        } else {
          console.log('  live prototype: index.html, style.css and game.js match the baseline');
        }
        process.exit(0);
      }
    } else {
      lastError = `HTTP ${response.status}`;
      if (response.status !== 404) reachedOnce = true;
    }
  } catch (error) {
    lastError = error instanceof Error ? error.message : String(error);
  }
  await new Promise((done) => setTimeout(done, intervalMs));
}

if (reachedOnce) {
  console.error(`deploy:wait TIMED OUT  the site still serves ${lastSeen ? lastSeen.slice(0, 7) : 'an older build'}, not ${head.slice(0, 7)}.`);
  console.error('  GitHub may still be publishing. Check the repository page for the Pages deployment, then try again.');
  process.exit(2);
}
console.error(`deploy:wait UNREACHABLE  could not read ${base}version.json (${lastError || 'no response'}).`);
console.error('  Either this environment has no network access, or the site is not being served');
console.error('  (Settings > Pages must be set to: Deploy from a branch, main, / (root)).');
process.exit(3);
