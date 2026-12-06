import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const logDir = join(root, 'logs')
const pkgDir = join(root, 'node_modules/@deepseek-ai/dsh')

function cliEntry() {
  const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
  const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.dsh ?? Object.values(pkg.bin ?? {})[0]
  if (!bin) throw new Error('dsh package has no bin entry')
  return join(pkgDir, bin)
}

function run(entry, args, timeoutMs = 120_000) {
  const result = spawnSync(process.execPath, [entry, ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env },
  })
  return {
    args,
    ok: result.status === 0,
    status: result.status,
    signal: result.signal,
    error: result.error?.message ?? null,
    stdout: (result.stdout ?? '').slice(0, 16_000),
    stderr: (result.stderr ?? '').slice(0, 16_000),
  }
}

const report = {
  ranAt: new Date().toISOString(),
  checks: [],
  liveTurn: process.env.DEEPSEEK_API_KEY
    ? 'pending'
    : 'skipped: DEEPSEEK_API_KEY is not set',
}

if (!existsSync(pkgDir)) {
  report.error = 'dsh is not installed; run npm install first'
} else {
  try {
    const entry = cliEntry()
    report.entry = entry
    report.checks.push(run(entry, ['--version'], 30_000))
    report.checks.push(run(entry, ['--help'], 30_000))
    report.checks.push(run(entry, ['--profile', 'web', '--dump-config'], 120_000))
    report.checks.push(run(entry, [
      '--profile', 'web', '--patch', './config/providers.example.yml', '--dump-config',
    ], 120_000))
    if (process.env.DEEPSEEK_API_KEY) {
      report.liveTurn = run(entry, ['headless', 'Reply with the single word OK.'], 180_000)
    }
  } catch (error) {
    report.error = error instanceof Error ? error.message : String(error)
  }
}

mkdirSync(logDir, { recursive: true })
writeFileSync(join(logDir, 'smoke.json'), `${JSON.stringify(report, null, 2)}\n`)

for (const check of report.checks) {
  console.log(`${check.ok ? 'ok  ' : 'FAIL'} dsh ${check.args.join(' ')}`)
  if (!check.ok) {
    console.log(check.stderr || check.stdout || check.error || 'no output')
  }
}
if (typeof report.liveTurn === 'object') {
  console.log(`${report.liveTurn.ok ? 'ok  ' : 'FAIL'} dsh headless live turn`)
  if (!report.liveTurn.ok) {
    console.log(report.liveTurn.stderr || report.liveTurn.stdout || report.liveTurn.error || 'no output')
  }
} else {
  console.log(`skip dsh headless live turn: ${report.liveTurn}`)
}

if (report.error) {
  console.error(report.error)
  process.exitCode = 1
} else if (report.checks.some(c => !c.ok) || (typeof report.liveTurn === 'object' && !report.liveTurn.ok)) {
  process.exitCode = 1
}
