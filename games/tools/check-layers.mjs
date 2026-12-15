#!/usr/bin/env node
// Layer check (static half of the purity guarantee).
//
// Two games share one engine in this package:
//
//   src/engine/core/        pure shared code: fixed-step maths, seeded random, hashing, events
//   src/engine/render/      three.js: renderer, sprite batch, light buffer, materials
//   src/engine/platform/    browser: frame loop, input, audio, saves, HUD shell, test hook
//   src/scroller/           the side-scroller:   content/ sim/ render/ platform/
//   src/openworld/          the open-world game: content/ sim/ render/ platform/
//
// This script enforces two things and fails (exit code 1) when either is broken.
//
// 1. Boundaries.
//    - src/engine never imports from a game.
//    - A game never imports from the other game.
//
// 2. Purity. Every `sim` folder, and src/engine/core, must run in plain Node
//    with no browser, no three.js and no hidden source of non-determinism.
//    Imports are an allow-list: a pure file may import only
//      - relative paths inside its own game's sim/ or content/ folder
//        (but not content/schema, which is for tests and tools),
//      - relative paths inside src/engine/core/,
//      - "planck", only from files inside a sim/physics/ folder,
//      - "inkjs", only from files inside a sim/story/ folder.
//    Globals are a deny-list: Math.random, Date, performance, timers, window,
//    document, navigator, storage, crypto, fetch, WebSocket and XMLHttpRequest.
//
// The runtime half is the tripwire test (tests/unit), which steps each sim with
// Math.random, Date and performance replaced by functions that throw. Keep both.
//
// Run from games/:  npm run check:layers
//
// This is a lint, not a parser. If it rejects correct code, fix this script in
// its own commit and note it in the milestone plan's Decision Log. Never weaken
// it to let through code that breaks a rule.

import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = join(appRoot, 'src');
const GAMES = ['scroller', 'openworld'];

const PACKAGE_ALLOW = [
  { name: 'planck', onlyIn: '/sim/physics/' },
  { name: 'inkjs', onlyIn: '/sim/story/' },
];

// (?<![.\w$]) means "not a property access and not part of a longer name".
const FORBIDDEN_GLOBALS = [
  { re: /(?<![.\w$])Math\s*\.\s*random\b/, why: 'use the seeded generator in world state' },
  { re: /(?<![.\w$])Date\b(?!\s*[:?])/, why: 'sim time is the tick counter' },
  { re: /(?<![.\w$])performance\s*\./, why: 'sim time is the tick counter' },
  { re: /(?<![.\w$])(setTimeout|setInterval|setImmediate|requestAnimationFrame|queueMicrotask)\s*\(/, why: 'schedule by tick, not by wall clock' },
  { re: /(?<![.\w$])(window|document|navigator|localStorage|sessionStorage|indexedDB|globalThis|crypto)\s*[.[]/, why: 'browser and platform globals belong in src/platform' },
  { re: /(?<![.\w$])fetch\s*\(\s*[^)\s]/, why: 'loading belongs in src/platform; pass data into the sim' },
  { re: /(?<![.\w$])(WebSocket|XMLHttpRequest)\b(?!\s*[:?])/, why: 'network belongs in src/platform' },
];

const REGEX_AFTER = '(,=:[!&|?{};+-*%<>~^';
const REGEX_AFTER_WORDS = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'yield', 'await']);

function listFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listFiles(full));
    else if (/\.(ts|mts|js|mjs)$/.test(name) && !/\.d\.ts$/.test(name)) out.push(full);
  }
  return out;
}

/**
 * Remove comments and regex-literal bodies, keeping line numbers.
 * With keepStrings false, string and template text is blanked too
 * (code inside `${...}` is always kept).
 */
function strip(source, keepStrings) {
  const n = source.length;
  let out = '';
  let i = 0;

  function regexAllowed() {
    const t = out.replace(/\s+$/, '');
    if (!t) return true;
    if (REGEX_AFTER.includes(t[t.length - 1])) return true;
    const word = /[A-Za-z_$][\w$]*$/.exec(t);
    return Boolean(word && REGEX_AFTER_WORDS.has(word[0]));
  }

  function readString(quote) {
    out += quote;
    i++;
    while (i < n && source[i] !== quote) {
      if (source[i] === '\n') break; // unterminated: stop at the line end
      if (source[i] === '\\') {
        if (keepStrings) out += source.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (keepStrings) out += source[i];
      i++;
    }
    if (source[i] === quote) {
      out += quote;
      i++;
    }
  }

  function readTemplate() {
    out += '`';
    i++;
    while (i < n) {
      const c = source[i];
      if (c === '`') {
        out += '`';
        i++;
        return;
      }
      if (c === '\\') {
        if (keepStrings) out += source.slice(i, i + 2);
        i += 2;
      } else if (c === '$' && source[i + 1] === '{') {
        out += '${';
        i += 2;
        run(true);
        out += '}';
        i++; // the closing brace
      } else {
        if (c === '\n') out += '\n';
        else if (keepStrings) out += c;
        i++;
      }
    }
  }

  /** Returns false (and consumes nothing) when the slash turns out not to open a regex. */
  function readRegex() {
    let j = i + 1;
    let inClass = false;
    while (j < n) {
      const c = source[j];
      if (c === '\n') return false;
      if (c === '\\') {
        j += 2;
        continue;
      }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) break;
      j++;
    }
    if (j >= n) return false;
    j++;
    while (j < n && /[a-z]/.test(source[j])) j++;
    out += '/re/';
    i = j;
    return true;
  }

  function run(insideTemplateExpression) {
    let depth = 0;
    while (i < n) {
      const c = source[i];
      const d = source[i + 1];
      if (c === '/' && d === '/') {
        while (i < n && source[i] !== '\n') i++;
      } else if (c === '/' && d === '*') {
        i += 2;
        while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
          if (source[i] === '\n') out += '\n';
          i++;
        }
        i += 2;
      } else if (c === '"' || c === "'") {
        readString(c);
      } else if (c === '`') {
        readTemplate();
      } else if (c === '/' && regexAllowed() && readRegex()) {
        // consumed
      } else {
        if (insideTemplateExpression) {
          if (c === '{') depth++;
          else if (c === '}') {
            if (depth === 0) return;
            depth--;
          }
        }
        out += c;
        i++;
      }
    }
  }

  run(false);
  return out;
}

function importSpecifiers(code) {
  const found = [];
  const patterns = [
    /\b(?:import|export)\b[^'"`;()]*?\bfrom\s*(['"])([^'"\n]+)\1/g,
    /\bimport\s*(['"])([^'"\n]+)\1/g,
    /\b(?:import|require)\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(code))) {
      found.push({ spec: m[2], line: code.slice(0, m.index).split('\n').length });
    }
  }
  return found;
}

/** Which game a path under src/ belongs to, or 'engine', or null. */
function ownerOf(rel) {
  const m = /^src\/([^/]+)\//.exec(rel);
  if (!m) return null;
  if (m[1] === 'engine') return 'engine';
  return GAMES.includes(m[1]) ? m[1] : null;
}

/** True for files that must be pure: any sim/ folder of a game, and src/engine/core. */
function isPure(rel) {
  return rel.startsWith('src/engine/core/') || GAMES.some((g) => rel.startsWith(`src/${g}/sim/`));
}

function resolveRelative(rel, spec) {
  return posix.normalize(posix.join(posix.dirname(rel), spec));
}

/** Boundary rule for every file under src/. Returns a reason string, or null when allowed. */
function checkBoundary(rel, spec) {
  if (!spec.startsWith('.')) return null;
  const from = ownerOf(rel);
  const to = ownerOf(resolveRelative(rel, spec) + '/');
  if (from === 'engine' && to && to !== 'engine') return `the engine must not import from a game (${to})`;
  if (from && from !== 'engine' && to && to !== 'engine' && to !== from) return `a game must not import from the other game (${to})`;
  return null;
}

/** Purity rule for pure files. Returns a reason string, or null when allowed. */
function checkPureImport(rel, spec) {
  if (spec.startsWith('.')) {
    const target = resolveRelative(rel, spec);
    if (/^src\/[^/]+\/content\/schema(\/|$)/.test(target)) {
      return 'content/schema is for tests and tools; runtime code must not import it';
    }
    if (target === 'src/engine/core' || target.startsWith('src/engine/core/')) return null;
    const game = ownerOf(rel);
    if (game && game !== 'engine') {
      if (target.startsWith(`src/${game}/sim/`) || target.startsWith(`src/${game}/content/`) || target === `src/${game}/content`) return null;
      return `pure code may import only from its own sim/ and content/ folders and from src/engine/core`;
    }
    return 'src/engine/core may import only from src/engine/core';
  }
  const pkg = PACKAGE_ALLOW.find((p) => spec === p.name || spec.startsWith(p.name + '/'));
  if (pkg) {
    return rel.includes(pkg.onlyIn) ? null : `"${pkg.name}" is allowed only inside a ${pkg.onlyIn.slice(1)} folder`;
  }
  return 'not on the allow-list for pure code (use relative imports; packages, three, node: modules and path aliases are not allowed here)';
}

if (!existsSync(srcRoot)) {
  console.log('check:layers OK  (src does not exist yet, nothing to check)');
  process.exit(0);
}

const problems = [];
const files = listFiles(srcRoot);
let pureCount = 0;

for (const file of files) {
  const rel = relative(appRoot, file).split(sep).join('/');
  const raw = readFileSync(file, 'utf8');
  const pure = isPure(rel);
  if (pure) pureCount++;

  for (const { spec, line } of importSpecifiers(strip(raw, true))) {
    const boundary = checkBoundary(rel, spec);
    if (boundary) problems.push(`${rel}:${line}  import "${spec}"  (${boundary})`);
    if (pure) {
      const why = checkPureImport(rel, spec);
      if (why) problems.push(`${rel}:${line}  import "${spec}"  (${why})`);
    }
  }

  if (!pure) continue;
  strip(raw, false)
    .split('\n')
    .forEach((text, index) => {
      for (const rule of FORBIDDEN_GLOBALS) {
        if (rule.re.test(text)) problems.push(`${rel}:${index + 1}  ${text.trim().slice(0, 80)}  (${rule.why})`);
      }
    });
}

if (problems.length) {
  console.error('check:layers FAILED');
  for (const p of problems) console.error('  ' + p);
  console.error('');
  console.error('See docs/ARCHITECTURE.md, "Layers".');
  process.exit(1);
}

console.log(`check:layers OK  ${files.length} files under src, ${pureCount} of them pure`);
