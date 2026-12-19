// Next.js 16 hands `params` and `searchParams` to pages, layouts, route
// handlers and share images as promises. A page or share image that still reads
// them the old way (`params: { slug: string }`, then `params.slug`) merges,
// type-checks and builds without a complaint, and then shows `undefined` where
// the value should be, or answers 404 when it looks something up by it. (An
// old-form layout or route handler is stopped by `next build` itself.)
// This test reads the source of every route file and fails on the old forms.
//
// It reads text, not types, so it is a tripwire and not a proof. The forms it
// was checked against, and the two it gets wrong, are in
// route-params.fixtures.ts; the last tests below hold it to that list.
//
// Zero dependencies: runs on the built-in Node test runner (`npm test`).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fixtures } from './route-params.fixtures.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const appDir = join(root, 'app')

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]
  )
}

// Every file Next.js calls with route props, image and sitemap files included.
const isRouteFile = (file: string) =>
  /\/(page|layout|route|default|template|opengraph-image|twitter-image|icon|apple-icon|sitemap)\.(ts|tsx|js|jsx)$/.test(file)
// The ones inside a folder named like [slug] are called with `params`.
const isDynamic = (file: string) => /\[[^/]+\]/.test(file)
// Only pages are called with `searchParams`.
const isPage = (file: string) => /\/page\.(ts|tsx|js|jsx)$/.test(file)

// What is wrong with the way one route file reads its props. Empty: nothing found.
function problems(file: string, source: string): string[] {
  const found: string[] = []
  if (!isRouteFile(file)) return found

  // A client file that only reads the useParams() hook has no params prop.
  const paramsFromHookOnly = /=\s*useParams\b/.test(source) && !/\bparams\??\s*:/.test(source)
  if (isDynamic(file) && /\bparams\b/.test(source) && !paramsFromHookOnly) {
    if (/\bparams\??\s*:\s*\{/.test(source)) {
      found.push(
        'types params as a plain object. In Next.js 16 it is a promise: ' +
          'type it as `params: Promise<{ ... }>` and `await` it before reading a field.'
      )
    }
    // Plain JavaScript has no types to check.
    if (
      /\.tsx?$/.test(file) &&
      !/\bparams\??\s*:\s*Promise<|\b(PageProps|LayoutProps|RouteContext)</.test(source)
    ) {
      found.push(
        'reads params without typing it as a promise ' +
          '(`params: Promise<{ ... }>`, or the generated PageProps / LayoutProps / RouteContext helper).'
      )
    }
    if (!/await\s+[\w.]*params\b|\buse\(\s*[\w.]*params\s*\)|\bparams\s*\.then\(/.test(source)) {
      found.push('never awaits params.')
    }
    if (/\b\w+\.params\.(?!then\()\w/.test(source)) {
      found.push('reads a field straight off props.params. Await it first.')
    }
  }

  // A client page that only reads the useSearchParams() hook has no searchParams prop.
  const searchFromHookOnly =
    /=\s*useSearchParams\b/.test(source) && !/\bsearchParams\??\s*:/.test(source)
  if (isPage(file) && /\bsearchParams\b/.test(source) && !searchFromHookOnly) {
    if (/\bsearchParams\??\s*:\s*\{/.test(source)) {
      found.push(
        'types searchParams as a plain object. In Next.js 16 it is a promise: ' +
          'type it as `searchParams: Promise<{ ... }>` and `await` it.'
      )
    }
    if (
      !/await\s+[\w.]*searchParams\b|\buse\(\s*[\w.]*searchParams\s*\)|\bsearchParams\s*\.then\(/.test(source)
    ) {
      found.push('never awaits searchParams.')
    }
  }

  return found
}

const routeFiles = walk(appDir)
  .map((file) => relative(root, file).split('\\').join('/'))
  .filter(isRouteFile)

test('the scan finds the dynamic routes (guards against an empty pass)', () => {
  for (const expected of [
    'app/learn/[slug]/page.tsx',
    'app/api/grants/[id]/status/route.ts',
    'app/api/grants/[id]/generate-docs/route.ts',
  ]) {
    assert.ok(routeFiles.includes(expected), `expected to scan ${expected}`)
  }
})

for (const file of routeFiles.filter((f) => isDynamic(f) || isPage(f))) {
  test(`${file} reads params and searchParams as promises`, () => {
    const found = problems(file, readFileSync(join(root, file), 'utf8'))
    assert.deepEqual(found, [], `${file}: ${found.join(' Also: ')}`)
  })
}

// The scan checked against itself: every form in the fixture list must get the
// verdict recorded there. A looser pattern turns a 'fail' entry green, a
// stricter one turns a 'pass' entry red.
test('the fixture list has both kinds (guards against an empty pass)', () => {
  assert.ok(fixtures.filter((fx) => fx.scan === 'pass').length >= 10)
  assert.ok(fixtures.filter((fx) => fx.scan === 'fail').length >= 10)
})

for (const fx of fixtures) {
  test(`scan must ${fx.scan}: ${fx.name}`, () => {
    const found = problems(fx.file, fx.source)
    assert.equal(found.length === 0 ? 'pass' : 'fail', fx.scan, found.join(' Also: ') || 'nothing found')
  })
}
