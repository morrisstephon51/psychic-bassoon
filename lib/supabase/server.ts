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
// The option is set last on purpose: nothing a caller passes can turn the
// saved copy back on for this client.
export const noStoreFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: 'no-store' })

export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: noStoreFetch } }
  )
}
