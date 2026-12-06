import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { packageName, parseArgs, scaffold } from '../index.mjs'

test('parses arguments and refuses unknown templates', () => {
  assert.deepEqual(parseArgs(['app', '--template', 'vite']), { dir: 'app', template: 'vite', help: false })
  assert.equal(parseArgs(['app']).template, 'next')
  assert.equal(parseArgs(['app', '--template=next']).template, 'next')
  assert.throws(() => parseArgs(['app', '--template', 'svelte']), /Unknown template/)
  assert.throws(() => parseArgs(['app', '--nope']), /Unknown option/)
})

test('package names are valid', () => {
  assert.equal(packageName('My Cool App'), 'my-cool-app')
  assert.equal(packageName('./x/.hidden'), 'hidden')
})

for (const [template, dir] of [['next', 'app'], ['vite', 'src']]) {
  test(`scaffolds ${template}`, () => {
    const root = mkdtempSync(join(tmpdir(), 'gully-'))
    try {
      const t = join(root, 'my-app')
      scaffold(t, template)
      for (const f of ['Demo.tsx', 'swap.ts', 'demo.css']) assert.ok(existsSync(join(t, dir, f)), f)
      assert.ok(existsSync(join(t, '.gitignore')))
      assert.ok(!existsSync(join(t, 'gitignore')))
      assert.equal(JSON.parse(readFileSync(join(t, 'package.json'), 'utf8')).name, 'my-app')
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}

test('refuses a directory that is not empty', () => {
  const root = mkdtempSync(join(tmpdir(), 'gully-'))
  try {
    writeFileSync(join(root, 'x'), '1')
    assert.throws(() => scaffold(root, 'vite'), /not empty/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('templates install the wallet package version released with this starter', () => {
  const wallet = JSON.parse(readFileSync(new URL('../../wallet/package.json', import.meta.url), 'utf8'))
  const want = `^${wallet.version.split('.').slice(0, 2).join('.')}.0`
  for (const t of ['next', 'vite']) {
    const pkg = JSON.parse(readFileSync(new URL(`../templates/${t}/package.json`, import.meta.url), 'utf8'))
    assert.equal(pkg.dependencies['@gullylabs/wallet'], want, t)
  }
})

test('runs when started through the npm bin symlink', { skip: process.platform === 'win32' && 'symlinks need admin on Windows' }, async () => {
  const { symlinkSync } = await import('node:fs')
  const { isMain } = await import('../index.mjs')
  const self = new URL('../index.mjs', import.meta.url)
  const root = mkdtempSync(join(tmpdir(), 'gully-'))
  try {
    const link = join(root, 'create-gully-app')
    symlinkSync(self, link)
    assert.equal(isMain(link), true)
    assert.equal(isMain(join(root, 'other.mjs')), false)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
