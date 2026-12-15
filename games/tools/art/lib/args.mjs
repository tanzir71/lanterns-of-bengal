// Command-line parsing and loud failure helpers.
// Arguments are key=value pairs (never --flags) so PowerShell and npm pass them through untouched.

export class ArtError extends Error {
  // A failure the user must act on: what failed, the measured value, the limit and what to do.
  constructor(message, details = {}) {
    super(message);
    this.details = details;
  }
}

export function parseArgs(argv) {
  const positional = [];
  const named = {};
  for (const raw of argv) {
    const eq = raw.indexOf('=');
    if (raw.startsWith('--')) {
      throw new ArtError(`Unknown flag "${raw}". Arguments are key=value pairs, for example id=veh-rickshaw.`);
    }
    if (eq > 0) named[raw.slice(0, eq)] = raw.slice(eq + 1);
    else positional.push(raw);
  }
  return { command: positional[0] || 'all', rest: positional.slice(1), named };
}

export function need(named, key, hint) {
  const v = named[key];
  if (v === undefined || v === '') throw new ArtError(`Missing argument ${key}=... ${hint || ''}`.trim());
  return v;
}

// Local calendar date as YYYY-MM-DD; the only clock read in the tools, used for provenance and
// contact-sheet names, never inside built atlases.
export function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function checkDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new ArtError(`date=${s} is not YYYY-MM-DD.`);
  return s;
}

// One formatted line per failed check; used by every command so failures read the same everywhere.
export function formatFailure(f) {
  const where = f.id ? `${f.id}` : '(pipeline)';
  const val = f.value === undefined ? '' : ` measured ${fmt(f.value)}`;
  const lim = f.limit === undefined ? '' : `, limit ${f.limit}`;
  const fix = f.fix ? `\n      fix: ${f.fix}` : '';
  return `  FAIL ${where} [${f.check}]${val}${lim}${fix}`;
}

export function fmt(v) {
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  if (Array.isArray(v)) return '[' + v.map(fmt).join(', ') + ']';
  if (v && typeof v === 'object') return JSON.stringify(v);
  return String(v);
}
