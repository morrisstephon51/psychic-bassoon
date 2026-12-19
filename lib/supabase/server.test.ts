// Regression tests for issue #57: Supabase reads answered from a saved copy.
//
// On Next.js 14 a `fetch` with no cache option is stored and reused, so the
// grants list, the deadline scan and the daily keep-alive stopped reaching the
// database after their first call. The service client now sends every request
// with `cache: 'no-store'`.
//
// These tests go through `createServiceClient()` itself, with the same calls
// the routes make, and look at what arrives at `fetch`. Testing the helper
// alone would stay green if the client stopped using it.
//
// Zero dependencies beyond supabase-js: runs on the built-in Node test runner.
//   node --test lib/supabase/server.test.ts   (or `npm test`)
process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:9'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key'

import { test, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServiceClient, noStoreFetch } from './server.ts'

type Seen = { url: string; method: string; cache: unknown }
const seen: Seen[] = []
const realFetch = globalThis.fetch

// Stand-in for the network: records what the client asked for and answers
// like an empty table. No request leaves the machine.
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  seen.push({
    url: String(input instanceof Request ? input.url : input),
    method: init?.method ?? 'GET',
    cache: init?.cache,
  })
  return new Response('[]', {
    status: 200,
    headers: { 'content-type': 'application/json', 'content-range': '*/0' },
  })
}) as typeof fetch

beforeEach(() => { seen.length = 0 })
after(() => { globalThis.fetch = realFetch })

test('the grants list read is sent with cache: no-store (issue #57)', async () => {
  const db = createServiceClient()
  await db
    .from('grants')
    .select('*, grant_documents(*)')
    .order('deadline', { ascending: true, nullsFirst: false })

  assert.equal(seen.length, 1)
  assert.match(seen[0].url, /\/rest\/v1\/grants\?/)
  assert.equal(seen[0].method, 'GET')
  assert.equal(seen[0].cache, 'no-store')
})

test('the deadline scan read is sent with cache: no-store', async () => {
  const db = createServiceClient()
  await db.from('grants').select('deadline, status, name, funder, amount_max')

  assert.equal(seen.length, 1)
  assert.equal(seen[0].method, 'GET')
  assert.equal(seen[0].cache, 'no-store')
})

test('the keep-alive check is sent with cache: no-store', async () => {
  const db = createServiceClient()
  await db.from('subscribers').select('id', { count: 'exact', head: true })

  assert.equal(seen.length, 1)
  assert.equal(seen[0].method, 'HEAD')
  assert.equal(seen[0].cache, 'no-store')
})

test('three reads in a row are three requests', async () => {
  const db = createServiceClient()
  for (let i = 0; i < 3; i++) await db.from('grants').select('*')

  assert.equal(seen.length, 3)
  assert.deepEqual(seen.map((s) => s.cache), ['no-store', 'no-store', 'no-store'])
})

test('writes carry the option too and still reach fetch', async () => {
  const db = createServiceClient()
  await db.from('subscribers').insert({ email: 'a@example.com' })
  await db.from('grants').update({ status: 'drafting' }).eq('id', 'x')

  assert.deepEqual(seen.map((s) => s.method), ['POST', 'PATCH'])
  assert.deepEqual(seen.map((s) => s.cache), ['no-store', 'no-store'])
})

test('a caller cannot switch the saved copy back on', async () => {
  await noStoreFetch('http://127.0.0.1:9/rest/v1/grants', { cache: 'force-cache' })

  assert.equal(seen.length, 1)
  assert.equal(seen[0].cache, 'no-store')
})

test('headers, method and body are passed through unchanged', async () => {
  let got: RequestInit | undefined
  const recording = globalThis.fetch
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    got = init
    return new Response('[]', { status: 200 })
  }) as typeof fetch
  try {
    await noStoreFetch('http://127.0.0.1:9/x', {
      method: 'POST',
      headers: { apikey: 'k' },
      body: '{"a":1}',
    })
  } finally {
    globalThis.fetch = recording
  }

  assert.equal(got?.method, 'POST')
  assert.deepEqual(got?.headers, { apikey: 'k' })
  assert.equal(got?.body, '{"a":1}')
  assert.equal(got?.cache, 'no-store')
})
