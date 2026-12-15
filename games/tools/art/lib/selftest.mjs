// selftest: synthetic fixtures drawn in code. Every check must pass good input and fail each kind
// of bad input, and the assertions are on measured numbers, not only on pass or fail.
import { load } from './context.mjs';
import { processMaster } from './process.mjs';
import * as F from './fixtures.mjs';
import { imageCases } from './selftest-images.mjs';
import { otherCases } from './selftest-other.mjs';

export function harness(cfg) {
  const results = [];
  const spec = (o = {}) => ({ id: 'selftest', view: 'side', kind: 'sprite', category: 'prop', sizeMetres: { length: 2.4 }, alphaRoute: 'auto', ...o });
  const run = (img, o = {}, sets = [{ name: 't', texelsPerMetre: 160 }]) => processMaster(img, spec(o), sets, cfg, { tmpDir: null });
  const fails = (res, prefix) => res.failures.some((f) => f.check.startsWith(prefix));
  const warns = (res, prefix) => res.warnings.some((f) => f.check.startsWith(prefix));
  const t = (name, ok, detail) => results.push({ name, ok: !!ok, detail });
  const alphaAt = (img, x, y) => img.data[(Math.round(y) * img.w + Math.round(x)) * 4 + 3];
  return { results, spec, run, fails, warns, t, alphaAt, F };
}

export async function runSelftest(named) {
  const { cfg, blocks, P } = load(named);
  const h = harness(cfg);
  const t0 = Date.now();
  await imageCases(h, cfg);
  await otherCases(h, cfg, blocks, P);
  let bad = 0;
  for (const r of h.results) {
    if (!r.ok) bad++;
    console.log(`${r.ok ? 'ok  ' : 'MISS'} ${r.name}${r.detail ? `  (${r.detail})` : ''}`);
  }
  console.log(`\n${h.results.length - bad} of ${h.results.length} assertions hold; ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
  return bad ? 1 : 0;
}

export { F };
