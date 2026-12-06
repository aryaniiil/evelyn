import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const read = p => readFileSync(join(root, p), 'utf8')

test('workspace has the phase 0 scaffold', () => {
  for (const p of [
    'package.json',
    '.env.example',
    'config/providers.example.yml',
    'docs/phase-0-foundation.md',
    'scripts/verify-environment.mjs',
    'scripts/inspect-packages.mjs',
    'scripts/smoke-test.mjs',
    'logs/.gitkeep',
  ]) {
    assert.equal(existsSync(join(root, p)), true, `missing ${p}`)
  }
})

test('upstream checkout exposes code and tracked architecture doc', () => {
  const checkout = join(root, '..', 'deepseek-harness')
  assert.equal(existsSync(join(checkout, 'apps', 'cli', 'src', 'bin.ts')), true)
  const output = execFileSync('git', ['-C', checkout, 'cat-file', '-e', 'HEAD:docs/architecture.md'], { encoding: 'utf8' })
  assert.equal(output, '')
})

test('module owners cover every phase', () => {
  for (const dir of readdirSync(join(root, 'src'))) {
    if (/^\d\d-/.test(dir)) {
      assert.equal(existsSync(join(root, 'src', dir, 'README.md')), true, `missing README in ${dir}`)
    }
  }
})

test('provider template stays credential-free and declares cache controls', () => {
  const example = read('config/providers.example.yml')
  assert.match(example, /apiKeyEnv: DEEPSEEK_API_KEY/)
  assert.match(example, /cacheRetention: (short|long)/)
  assert.match(example, /promptCacheKeyMode/)
  assert.doesNotMatch(read('.env.example'), /DEEPSEEK_API_KEY=.+/)
})

test('inventory records reusable components and gaps', () => {
  const doc = read('docs/phase-0-foundation.md')
  for (const term of ['ctx.computerUse', 'ctx.browserUse', 'ctx.jobs', 'ctx.llm', 'Prompt caching', 'Missing capabilities']) {
    assert.match(doc, new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  }
})
