import { createClient } from '@supabase/supabase-js'

// Every request this client makes goes out with `cache: 'no-store'`.
//
// supabase-js reads with `fetch`, and Next.js 14 keeps the reply to a `fetch`
// that carries no cache option and answers later calls from that copy, on
// routes marked `force-dynamic` too. The grants list, the deadline scan and
// the daily keep-alive each reached the database once and then repeated that
// first answer (issue #57). Setting the option here does not depend on the
// framework default, so it holds on Next.js 14 and on later versions alike.
//
// The option is set last on purpose, and a revalidate time is taken off
// first, because on Next.js 14 a `next: { revalidate }` beside
// `cache: 'no-store'` wins, with a warning, and the reply is saved again. It
// can arrive two ways: in the options (dropped here) or riding on a Request
// object (the Request is copied, and the copy does not carry it). Measured on
// 14.2.35 and 16.5.3: nothing a caller passes turns the saved copy back on.
//
// A route's own setting still can. A route file that exports
// `fetchCache = 'force-cache'` gets saved replies again whatever this client
// sends, and `'only-cache'` makes every call fail. No route sets either.
export const noStoreFetch: typeof fetch = (input, init) => {
  const { next: _next, ...rest } = (init ?? {}) as RequestInit & { next?: unknown }
  const target = input instanceof Request ? new Request(input) : input
  return fetch(target, { ...rest, cache: 'no-store' })
}

export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: noStoreFetch } }
  )
}
