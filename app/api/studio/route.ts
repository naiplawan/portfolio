import { z } from 'zod'
import { articleSchema, articleSlug } from '@/lib/journal/model'
import { ContentConflict, proposeArticle, readMain } from '@/lib/studio/github'

const payload = z.discriminatedUnion('action', [
  z.object({ action: z.literal('sync') }),
  z.object({
    action: z.literal('propose'), slug: z.string().regex(articleSlug).max(86),
    entry: articleSchema, original: articleSchema.nullable(),
  }),
])

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== 'development' || process.env.JOURNAL_STUDIO !== '1') {
    return new Response(null, { status: 404 })
  }
  const headers = request.headers
  if (headers.get('host') !== '127.0.0.1:3377' ||
    headers.get('origin') !== 'http://127.0.0.1:3377' ||
    headers.get('sec-fetch-site') !== 'same-origin' ||
    headers.get('x-journal-studio') !== '1' ||
    headers.get('content-type') !== 'application/json') {
    return new Response(null, { status: 403 })
  }
  const length = Number(headers.get('content-length'))
  if (!length || length > 550_000) return new Response(null, { status: 413 })
  const parsed = payload.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return new Response(null, { status: 400 })
  try {
    const data = parsed.data
    if (data.action === 'sync') return Response.json({ articles: await readMain() })
    return Response.json(await proposeArticle(data, data.original))
  } catch (e) {
    return new Response(null, { status: e instanceof ContentConflict ? 409 : 502 })
  }
}
