#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gamesRoot } from './site-lib.mjs'

const steps = [
  ['typecheck'],
  ['check:layers'],
  ['check:legacy'],
  ['test'],
  ['art', 'validate'],
  ['audio:validate'],
  ['build:site'],
  ['check:site'],
  ['test:e2e'],
]

const dir = join(gamesRoot, '.verify')
mkdirSync(dir, { recursive: true })
const report = { startedAt: new Date().toISOString(), passed: false, steps: [] }
const save = () => writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n')
save()

// Use the calling npm CLI with Node directly. No shell, detached processes or
// platform-specific npm.cmd handling. Preserve the output of the first failure.
for (const [name, ...args] of steps) {
  console.log(`\n--- ${name} ---`)
  const start = performance.now()
  const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', name, '--', ...args], {
    cwd: gamesRoot, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  })
  const output = [result.stdout, result.stderr, result.error?.message].filter(Boolean).join('\n')
  const passed = !result.error && result.status === 0
  const ms = Math.round(performance.now() - start)
  console.log(output.trimEnd())
  report.steps.push({ name, passed, ms, exitCode: result.status, signal: result.signal, output })
  save()
  if (!passed) {
    process.exitCode = 1
    break
  }
}

report.passed = report.steps.length === steps.length && report.steps.every(step => step.passed)
report.finishedAt = new Date().toISOString()
save()
console.table(report.steps.map(({ name, passed, ms }) => ({ name, result: passed ? 'PASS' : 'FAIL', ms })))
console.log(`verify ${report.passed ? 'OK' : 'FAILED'}  .verify/report.json`)
