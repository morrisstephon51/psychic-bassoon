// Small route files that route-params.test.ts checks itself against.
//
// `served` is what Next.js 16.5.3 did with the file. Each one was written under
// app/zz/, built with `next build`, and requested with `hello` in the address:
//   'right'        the answer contained hello
//   'wrong'        the build passed and the answer contained `undefined`
//   'build fails'  `next build` stopped on the file, so it cannot be deployed
// (The useSearchParams() page fills its text in the browser, so that one was
// read in Chrome. The two share images were compared as pictures.)
// `scan` is what the test must say about the file.
//
// Two entries disagree on purpose and say so in their name. One is a wrong
// file the scan passes: it reads text, not types, and cannot see it. One is a
// right file the scan fails. They are listed so that nobody takes a green or a
// red run to mean more than it does.
export type Fixture = {
  name: string
  file: string
  served: 'right' | 'wrong' | 'build fails'
  scan: 'pass' | 'fail'
  source: string
}

export const fixtures: Fixture[] = [
  // ---- forms that work ----
  {
    name: 'page typed with the generated PageProps helper',
    file: 'app/zz/r1/[slug]/page.tsx',
    served: 'right',
    scan: 'pass',
    source: `
export default async function Page(props: PageProps<'/zz/r1/[slug]'>) {
  const { slug } = await props.params
  return <p>{'slug=[' + slug + ']'}</p>
}
`,
  },
  {
    name: 'route handler typed with the generated RouteContext helper',
    file: 'app/zz/r2/[id]/route.ts',
    served: 'right',
    scan: 'pass',
    source: `
export async function GET(_req: Request, ctx: RouteContext<'/zz/r2/[id]'>) {
  const { id } = await ctx.params
  return Response.json({ seen: 'id=[' + id + ']' })
}
`,
  },
  {
    name: 'client page that reads the useParams() hook',
    file: 'app/zz/r3/[slug]/page.tsx',
    served: 'right',
    scan: 'pass',
    source: `
'use client'
import { useParams } from 'next/navigation'
export default function Page() {
  const params = useParams<{ slug: string }>()
  return <p>{'slug=[' + params.slug + ']'}</p>
}
`,
  },
  {
    name: 'page that awaits props.params into a variable called params',
    file: 'app/zz/r4/[slug]/page.tsx',
    served: 'right',
    scan: 'pass',
    source: `
export default async function Page(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params
  return <p>{'slug=[' + params.slug + ']'}</p>
}
`,
  },
  {
    name: 'page that takes { params } and awaits it',
    file: 'app/zz/r5/[slug]/page.tsx',
    served: 'right',
    scan: 'pass',
    source: `
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return <p>{'slug=[' + slug + ']'}</p>
}
`,
  },
  {
    name: 'client page that unwraps params with use()',
    file: 'app/zz/r6/[slug]/page.tsx',
    served: 'right',
    scan: 'pass',
    source: `
'use client'
import { use } from 'react'
export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  return <p>{'slug=[' + slug + ']'}</p>
}
`,
  },
  {
    name: 'plain JavaScript page that awaits params (nothing to type)',
    file: 'app/zz/r7/[slug]/page.jsx',
    served: 'right',
    scan: 'pass',
    source: `
export default async function Page({ params }) {
  const { slug } = await params
  return <p>{'slug=[' + slug + ']'}</p>
}
`,
  },
  {
    name: 'page that reads the promise with .then()',
    file: 'app/zz/r8/[slug]/page.tsx',
    served: 'right',
    scan: 'pass',
    source: `
export default function Page(props: PageProps<'/zz/r8/[slug]'>) {
  return props.params.then(({ slug }) => <p>{'slug=[' + slug + ']'}</p>)
}
`,
  },
  {
    name: 'layout typed with the generated LayoutProps helper',
    file: 'app/zz/r9/[slug]/layout.tsx',
    served: 'right',
    scan: 'pass',
    source: `
export default async function Layout(props: LayoutProps<'/zz/r9/[slug]'>) {
  const { slug } = await props.params
  return <section data-seen={'slug=[' + slug + ']'}>{props.children}</section>
}
`,
  },
  {
    name: 'page that awaits searchParams',
    file: 'app/zz/r10/page.tsx',
    served: 'right',
    scan: 'pass',
    source: `
export default async function Page(props: { searchParams: Promise<{ tag?: string }> }) {
  const { tag } = await props.searchParams
  return <p>{'tag=[' + tag + ']'}</p>
}
`,
  },
  {
    name: 'route handler that takes { params } and awaits it',
    file: 'app/zz/r11/[id]/route.ts',
    served: 'right',
    scan: 'pass',
    source: `
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return Response.json({ seen: 'id=[' + id + ']' })
}
`,
  },
  {
    name: 'share image that awaits params',
    file: 'app/zz/r12/[slug]/opengraph-image.tsx',
    served: 'right',
    scan: 'pass',
    source: `
import { ImageResponse } from 'next/og'
export const size = { width: 400, height: 200 }
export const contentType = 'image/png'
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return new ImageResponse(
    <div style={{ fontSize: 40, display: 'flex' }}>{'slug=[' + slug + ']'}</div>,
    size
  )
}
`,
  },

  {
    name: 'client page that reads the useSearchParams() hook',
    file: 'app/zz/r13/page.tsx',
    served: 'right',
    scan: 'pass',
    source: `
'use client'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
function Inner() {
  const searchParams = useSearchParams()
  return <p>{'tag=[' + searchParams.get('tag') + ']'}</p>
}
export default function Page() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  )
}
`,
  },
  {
    name: 'page in a [slug] folder that never reads params',
    file: 'app/zz/r14/[slug]/page.tsx',
    served: 'right',
    scan: 'pass',
    source: `
export default function Page() {
  return <p>{'slug=[hello]'}</p>
}
`,
  },

  // ---- forms that serve `undefined`, or stop the build ----
  {
    name: 'page in the plain Next.js 14 form',
    file: 'app/zz/w1/[slug]/page.tsx',
    served: 'wrong',
    scan: 'fail',
    source: `
export default function Page({ params }: { params: { slug: string } }) {
  return <p>{'slug=[' + params.slug + ']'}</p>
}
`,
  },
  {
    name: 'share image in the Next.js 14 form',
    file: 'app/zz/w2/[slug]/opengraph-image.tsx',
    served: 'wrong',
    scan: 'fail',
    source: `
import { ImageResponse } from 'next/og'
export const size = { width: 400, height: 200 }
export const contentType = 'image/png'
export default function Image({ params }: { params: { slug: string } }) {
  return new ImageResponse(
    <div style={{ fontSize: 40, display: 'flex' }}>{'slug=[' + params.slug + ']'}</div>,
    size
  )
}
`,
  },
  {
    name: 'page that reads searchParams the Next.js 14 way, in a folder with no [brackets]',
    file: 'app/zz/w3/page.tsx',
    served: 'wrong',
    scan: 'fail',
    source: `
export default function Page({ searchParams }: { searchParams: { tag?: string } }) {
  return <p>{'tag=[' + searchParams.tag + ']'}</p>
}
`,
  },
  {
    name: 'metadata awaits, the page reads props.params.slug on a loosely typed prop',
    file: 'app/zz/w4/[slug]/page.tsx',
    served: 'wrong',
    scan: 'fail',
    source: `
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata(props: Props) {
  const { slug } = await props.params
  return { title: slug }
}
export default function Page(props: any) {
  return <p>{'slug=[' + props.params.slug + ']'}</p>
}
`,
  },
  {
    name: 'plain JavaScript page in the Next.js 14 form',
    file: 'app/zz/w5/[slug]/page.jsx',
    served: 'wrong',
    scan: 'fail',
    source: `
export default function Page({ params }) {
  return <p>{'slug=[' + params.slug + ']'}</p>
}
`,
  },
  {
    name: 'route handler in the Next.js 14 form',
    file: 'app/zz/w6/[id]/route.ts',
    served: 'build fails',
    scan: 'fail',
    source: `
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  return Response.json({ seen: 'id=[' + params.id + ']' })
}
`,
  },
  {
    name: 'layout in the Next.js 14 form',
    file: 'app/zz/w10/[slug]/layout.tsx',
    served: 'build fails',
    scan: 'fail',
    source: `
export default function Layout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  return <section data-seen={'slug=[' + params.slug + ']'}>{children}</section>
}
`,
  },
  {
    name: 'page that types params as a promise and never awaits it',
    file: 'app/zz/w7/[slug]/page.tsx',
    served: 'wrong',
    scan: 'fail',
    source: `
export default function Page(props: { params: Promise<{ slug: string }> }) {
  const p = props.params as unknown as { slug: string }
  return <p>{'slug=[' + p.slug + ']'}</p>
}
`,
  },

  {
    name: 'page whose props are an interface with params as a plain object (the form in PR #1)',
    file: 'app/zz/w11/[slug]/page.tsx',
    served: 'wrong',
    scan: 'fail',
    source: `
interface ResourcePageProps {
  params: { slug: string }
}
export async function generateMetadata({ params }: ResourcePageProps) {
  return { title: params.slug }
}
export default function Page({ params }: ResourcePageProps) {
  return <p>{'slug=[' + params.slug + ']'}</p>
}
`,
  },
  {
    name: 'page that hides the plain-object type behind a type name',
    file: 'app/zz/w12/[slug]/page.tsx',
    served: 'wrong',
    scan: 'fail',
    source: `
type Params = { slug: string }
export default function Page({ params }: { params: Params }) {
  return <p>{'slug=[' + params.slug + ']'}</p>
}
`,
  },

  {
    name: 'page that takes { searchParams }: any and reads searchParams.tag',
    file: 'app/zz/w9/page.tsx',
    served: 'wrong',
    scan: 'fail',
    source: `
export default function Page({ searchParams }: any) {
  return <p>{'tag=[' + searchParams.tag + ']'}</p>
}
`,
  },

  {
    name: 'metadata is right, the page itself is still in the Next.js 14 form',
    file: 'app/zz/w13/[slug]/page.tsx',
    served: 'wrong',
    scan: 'fail',
    source: `
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata(props: Props) {
  const { slug } = await props.params
  return { title: slug }
}
export default function Page({ params }: { params: { slug: string } }) {
  return <p>{'slug=[' + params.slug + ']'}</p>
}
`,
  },
  {
    name: 'metadata awaits searchParams, the page itself still reads it the Next.js 14 way',
    file: 'app/zz/w14/page.tsx',
    served: 'wrong',
    scan: 'fail',
    source: `
type Props = { searchParams: Promise<{ tag?: string }> }
export async function generateMetadata(props: Props) {
  const { tag } = await props.searchParams
  return { title: tag ?? 'none' }
}
export default function Page({ searchParams }: { searchParams: { tag?: string } }) {
  return <p>{'tag=[' + searchParams.tag + ']'}</p>
}
`,
  },

  // ---- where the scan and Next.js disagree (see the note at the top) ----
  {
    name: 'NOT CAUGHT: metadata awaits, the page takes { params }: any and reads params.slug',
    file: 'app/zz/w8/[slug]/page.tsx',
    served: 'wrong',
    scan: 'pass',
    source: `
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata(props: Props) {
  const { slug } = await props.params
  return { title: slug }
}
export default function Page({ params }: any) {
  return <p>{'slug=[' + params.slug + ']'}</p>
}
`,
  },
  {
    name: 'FALSE ALARM: right page that hides Promise<...> behind a type name',
    file: 'app/zz/r15/[slug]/page.tsx',
    served: 'right',
    scan: 'fail',
    source: `
type Params = Promise<{ slug: string }>
export default async function Page({ params }: { params: Params }) {
  const { slug } = await params
  return <p>{'slug=[' + slug + ']'}</p>
}
`,
  },
]
