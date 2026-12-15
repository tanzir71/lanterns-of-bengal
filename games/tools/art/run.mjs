// The art pipeline's single entry point: node tools/art/run.mjs <command> [key=value ...]
// (npm run art runs "all"). Arguments are key=value pairs so PowerShell and npm pass them through.
import { parseArgs, ArtError } from './lib/args.mjs';

const HELP = `Lanterns of Bengal art pipeline. Run from games/.
  node tools/art/run.mjs <command> [key=value ...]

  all        (default, npm run art) bake code rows, process every master, validate, pack, encode,
             contact sheets, frame maps. Missing masters: validate only, rebuild nothing.
             build=release packs approved rows only; date=YYYY-MM-DD names the contact sheets.
  validate   manifest and committed atlases only (for npm run verify)
  status     ids by status, what is missing, what failed last time
  prompt     id=<id>  the exact prompt (image rows) or module brief (code rows), recorded in tmp/
  ingest     id=<id> from=<file> [model=... tool=... refs=a,b edits=...]
  bake       id=<id> | all  [force=1 browser=<chrome path>]
  check      id=<id> | from=<file> view=side|top|tile [size=<m>x<m> kind=sprite|strip|tile]
  split      from=<sheet> out=<dir under art-src/ or tmp/> [merge=<px> min=<fraction> route=...]
  smoke      [dir=<folder>]  the A0 smoke test verdict
  selftest   synthetic fixtures; every check must pass good input and fail bad input
Common: root=<folder> runs on another copy of the data folders (tests and proofs only).`;

const COMMANDS = {
  all: async (n) => (await import('./lib/build.mjs')).runAll(n),
  validate: async (n) => (await import('./lib/build.mjs')).runValidate(n),
  status: async (n) => (await import('./lib/commands.mjs')).runStatus(n),
  prompt: async (n) => (await import('./lib/commands.mjs')).runPrompt(n),
  ingest: async (n) => (await import('./lib/commands.mjs')).runIngest(n),
  bake: async (n) => (await import('./lib/commands.mjs')).runBake(n),
  check: async (n) => (await import('./lib/check.mjs')).runCheck(n),
  split: async (n) => (await import('./lib/split.mjs')).runSplit(n),
  smoke: async (n) => (await import('./lib/smoke.mjs')).runSmoke(n),
  selftest: async (n) => (await import('./lib/selftest.mjs')).runSelftest(n),
  help: async () => { console.log(HELP); return 0; },
};

try {
  const { command, named } = parseArgs(process.argv.slice(2));
  const fn = COMMANDS[command];
  if (!fn) { console.error(`Unknown command "${command}".\n\n${HELP}`); process.exit(2); }
  process.exitCode = await fn(named);
} catch (e) {
  if (e instanceof ArtError) {
    console.error(`FAIL ${e.message}`);
    if (e.details && e.details.fix) console.error(`  fix: ${e.details.fix}`);
    process.exitCode = 1;
  } else {
    console.error(e);
    process.exitCode = 2;
  }
}
