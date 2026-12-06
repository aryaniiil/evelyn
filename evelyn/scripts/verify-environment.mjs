import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const logDir = join(root, 'logs')
const minNode = [24, 9]
const [major, minor] = process.versions.node.split('.').map(Number)

const requiredPaths = [
  'package.json',
  '.env.example',
  'config/providers.example.yml',
  'docs/phase-0-foundation.md',
  'src/README.md',
  '../deepseek-harness/docs/architecture.md',
]
const credentialVars = ['DEEPSEEK_API_KEY', 'OPENAI_API_KEY', 'ANTHROPIC_API_KEY']

const report = {
  checkedAt: new Date().toISOString(),
  node: process.versions.node,
  platform: `${process.platform}/${process.arch}`,
  nodeSupported: major > minNode[0] || (major === minNode[0] && minor >= minNode[1]),
  paths: Object.fromEntries(requiredPaths.map(p => [p, existsSync(join(root, p))])),
  credentials: Object.fromEntries(credentialVars.map(k => [k, Boolean(process.env[k])])),
  harness: null,
}

try {
  const pkg = JSON.parse(readFileSync(join(root, 'node_modules/@deepseek-ai/dsh/package.json'), 'utf8'))
  report.harness = { installed: true, version: pkg.version, engine: pkg.engines?.node ?? null }
} catch {
  report.harness = { installed: false }
}

mkdirSync(logDir, { recursive: true })
writeFileSync(join(logDir, 'environment.json'), `${JSON.stringify(report, null, 2)}\n`)

for (const [p, ok] of Object.entries(report.paths)) {
  console.log(`${ok ? 'ok  ' : 'MISS'} ${p}`)
}
for (const [k, set] of Object.entries(report.credentials)) {
  console.log(`${set ? 'set ' : 'unset'} ${k}`)
}
console.log(`node ${report.node}: ${report.nodeSupported ? 'supported' : 'unsupported'}`)
console.log(`dsh: ${report.harness.installed ? report.harness.version : 'not installed'}`)

if (!report.nodeSupported || !report.harness.installed || Object.values(report.paths).some(ok => !ok)) {
  process.exitCode = 1
}
