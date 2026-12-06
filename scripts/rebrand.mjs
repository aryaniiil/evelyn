// Rebrand product-visible strings in the DeepSeek Harness source checkout.
// Identifiers, env names, package names, and wire fields are intentionally untouched.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const harness = join(root, 'deepseek-harness')
const roots = ['apps/web', 'packages/client', 'packages/bundle']

const replacements = [
  ['DeepSeek Harness', 'Evelyn'],
  ['DSH Local Build', 'Evelyn'],
  ['DSH trial credit', 'Evelyn trial credit'],
  ['DSH 体验赠金', 'Evelyn 体验赠金'],
  ['定制 DSH', '定制 Evelyn'],
]
const regexReplacements = [[/\bDSH\b/g, 'Evelyn']]

let changed = 0
let files = 0

function walk(path) {
  for (const name of readdirSync(path)) {
    if (name === 'node_modules' || name === 'lib' || name === 'tests' || name === 'snapshots' || name === 'dist') continue
    const full = join(path, name)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      walk(full)
      continue
    }
    if (!/\.(ts|tsx|html|json|yml|yaml|css)$/.test(name)) continue
    let text = readFileSync(full, 'utf8')
    let next = text
    for (const [from, to] of replacements) next = next.split(from).join(to)
    for (const [from, to] of regexReplacements) next = next.replace(from, to)
    if (next !== text) {
      writeFileSync(full, next)
      files++
      changed += replacements.filter(([from]) => text.includes(from)).length
    }
  }
}

for (const rel of roots) walk(join(harness, rel))
console.log(`rebranded ${changed} occurrences in ${files} files`)
