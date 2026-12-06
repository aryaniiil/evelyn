import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const scope = join(root, 'node_modules/@deepseek-ai')
const logDir = join(root, 'logs')

const groups = {
  computerUse: /computer-use|cua/,
  browserUse: /browser-use|stagehand|playwright|chrome-devtools/,
  shell: /shell|bash|pwsh|subprocess|terminal/,
  ssh: /ssh/,
  jobs: /jobs|schedule|workflow|webhook/,
  llm: /llm|token-meter/,
}

const installed = []
if (existsSync(scope)) {
  for (const name of readdirSync(scope)) {
    if (!name.startsWith('dsh-') && name !== 'cordis' && name !== 'schemastery') continue
    let version = null
    try {
      version = JSON.parse(readFileSync(join(scope, name, 'package.json'), 'utf8')).version
    } catch {
      // A directory without a manifest is not an installed package.
    }
    if (version) installed.push({ name: `@deepseek-ai/${name}`, version })
  }
}
installed.sort((a, b) => a.name.localeCompare(b.name))

const capabilities = Object.fromEntries(
  Object.entries(groups).map(([key, pattern]) => [key, installed.filter(p => pattern.test(p.name)).map(p => p.name)]),
)
const report = { inspectedAt: new Date().toISOString(), installed, capabilities }

mkdirSync(logDir, { recursive: true })
writeFileSync(join(logDir, 'packages.json'), `${JSON.stringify(report, null, 2)}\n`)

console.log(`installed dsh packages: ${installed.length}`)
for (const [key, names] of Object.entries(capabilities)) {
  console.log(`${key}: ${names.length}`)
}
