// Next.js 16 hands route params to pages, layouts and route handlers as a
// promise. A file that still reads them the old way (`params: { slug: string }`,
// then `params.slug`) merges, type-checks and builds without a complaint, and
// then every address under it answers 404, because `params.slug` is undefined.
// This test reads the source of every dynamic route and fails on the old form.
//
// Zero dependencies: runs on the built-in Node test runner (`npm test`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const appDir = join(root, 'app')

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]
  )
}

// Files Next.js calls with `params`, inside a folder named like [slug].
const dynamicRouteFiles = walk(appDir)
  .map((file) => relative(root, file).split('\\').join('/'))
  .filter((file) => /\[[^/]+\]/.test(file))
  .filter((file) => /\/(page|layout|route|default|template)\.(ts|tsx|js|jsx)$/.test(file))

test('the scan finds the dynamic routes (guards against an empty pass)', () => {
  for (const expected of [
    'app/learn/[slug]/page.tsx',
    'app/api/grants/[id]/status/route.ts',
    'app/api/grants/[id]/generate-docs/route.ts',
  ]) {
    assert.ok(dynamicRouteFiles.includes(expected), `expected to scan ${expected}`)
  }
})

for (const file of dynamicRouteFiles) {
  test(`${file} treats params as a promise`, () => {
    const source = readFileSync(join(root, file), 'utf8')
    if (!/\bparams\b/.test(source)) return // does not read params at all

    assert.doesNotMatch(
      source,
      /\bparams\??\s*:\s*\{/,
      `${file} types params as a plain object. In Next.js 16 it is a promise: ` +
        'type it as `params: Promise<{ ... }>` and `await` it before reading a field.'
    )
    assert.match(
      source,
      /\bparams\??\s*:\s*Promise</,
      `${file} reads params without typing it as a promise.`
    )
    assert.match(
      source,
      /await\s+[\w.]*params\b|\buse\(\s*[\w.]*params\s*\)/,
      `${file} never awaits params.`
    )
  })
}
