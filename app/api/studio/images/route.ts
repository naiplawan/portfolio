import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { renderJournalCard } from '@/app/journal-card/render'
import { renderDesignCard } from '@/app/opengraph-image/render'
import { previewRequest } from '@/lib/sharing'
import { requireSession, Unauthorized } from '@/lib/studio/auth'
import { payload, readBody, reply, sessionCookie, trustedRequest } from '@/lib/studio/http'
import { InvalidImage, saveImage, uploadLimit } from '@/lib/studio/images'
import { configuredStorage, Conflict, LimitExceeded } from '@/lib/studio/storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const headers = {
  'Content-Type': 'image/png', 'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex', 'Cross-Origin-Resource-Policy': 'same-origin', Vary: 'Cookie, Origin, Sec-Fetch-Site',
}

async function handle(request: NextRequest) {
  const store = configuredStorage()
  if (!store?.images) return reply({ error: 'disabled' }, 404)
  const production = process.env.VERCEL_ENV === 'production'
  const upload = request.headers.get('content-type') === 'image/png'
  const read = request.method === 'GET'
  if (read ? request.headers.get('sec-fetch-site') !== 'same-origin' :
    !trustedRequest(request.headers, production, upload ? 'image/png' : 'application/json')) {
    return reply({ error: 'origin' }, 403)
  }
  await requireSession(store, request.cookies.get(sessionCookie(production))?.value)
  if (read) {
    const id = z.uuid().safeParse(request.nextUrl.searchParams.get('id'))
    if (!id.success) return reply({ error: 'invalid' }, 400)
    const bytes = await store.images.read(id.data)
    if (!bytes) return reply({ error: 'notFound' }, 404)
    return new Response(new Uint8Array(bytes), { headers })
  }
  if (upload) {
    const input = await readBody(request, uploadLimit)
    if (!input) return reply({ error: 'invalidImage' }, 400)
    return reply(await saveImage(store, input))
  }
  const parsed = previewRequest.safeParse(await payload(request))
  if (!parsed.success) return reply({ error: 'invalid' }, 400)
  const { locale, image } = parsed.data
  const card = await (image.kind === 'journal' ? renderJournalCard(image, locale) : renderDesignCard(image, locale))
  return new Response(await card.arrayBuffer(), { headers })
}

async function route(request: NextRequest) {
  try { return await handle(request) }
  catch (error) {
    if (error instanceof Unauthorized) return reply({ error: 'unauthorized' }, 401)
    if (error instanceof LimitExceeded) return reply({ error: 'size' }, 413)
    if (error instanceof InvalidImage) return reply({ error: 'invalidImage' }, 400)
    if (error instanceof Conflict) return reply({ error: 'conflict' }, 409)
    console.error('Studio image request failed', error instanceof Error ? error.name : 'unknown')
    return reply({ error: 'unavailable' }, 503)
  }
}

export { route as GET, route as POST }
