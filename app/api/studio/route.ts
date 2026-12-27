import { after, NextRequest, NextResponse } from 'next/server'
import { SITE_URL } from '@/lib/constants'
import { notifyArticleChange } from '@/lib/indexnow'
import { refreshJournal, refreshVerification } from '@/lib/journal/live'
import { authenticate, authSchema, requireSession, sessionSeconds, Throttled, Unauthorized } from '@/lib/studio/auth'
import { commitEdit, editSchema, loadCatalog, updateVerification } from '@/lib/studio/catalog'
import { proofRequest } from '@/lib/studio/verification'
import { configuredStorage, Conflict, LimitExceeded } from '@/lib/studio/storage'

export const runtime = 'nodejs'

function reply(body: object, status = 200) {
  return NextResponse.json(body, {
    status, headers: { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Origin, Cookie, Sec-Fetch-Site' },
  })
}

function trustedRequest(headers: Headers, production: boolean) {
  const origin = headers.get('origin')
  const host = headers.get('host')
  if (!origin || !host || headers.get('sec-fetch-site') !== 'same-origin' ||
    headers.get('x-journal-studio') !== '1' || headers.get('content-type') !== 'application/json') return false
  if (production) return origin === SITE_URL && host === new URL(SITE_URL).host
  return /^(?:127\.0\.0\.1|localhost):[0-9]+$/.test(host) && origin === 'http://' + host
}

async function payload(request: Request) {
  const limit = 512_000
  if (Number(request.headers.get('content-length')) > limit) throw new LimitExceeded()
  const reader = request.body?.getReader()
  if (!reader) return null
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      throw new LimitExceeded()
    }
    chunks.push(value)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { return null }
}

export async function POST(request: NextRequest) {
  try {
    const store = configuredStorage()
    if (!store) return reply({ error: 'disabled' }, 404)
    const production = process.env.VERCEL_ENV === 'production'
    if (!trustedRequest(request.headers, production)) return reply({ error: 'origin' }, 403)
    const name = production ? '__Host-journal' : 'journal-sandbox'
    const address = production ? request.headers.get('x-vercel-forwarded-for') || 'unknown' : 'sandbox'
    const session = request.cookies.get(name)?.value
    const body = await payload(request)
    if (!body || typeof body.action !== 'string') return reply({ error: 'invalid' }, 400)
    if (['activate', 'login', 'logout', 'changePassword'].includes(body.action)) {
      const input = authSchema.safeParse(body)
      if (!input.success) return reply({ error: 'invalid' }, 400)
      const token = await authenticate(store, input.data, address, session)
      const response = reply({ ok: true })
      response.cookies.set(name, token ?? '', {
        httpOnly: true, secure: production, sameSite: 'strict', path: '/', maxAge: token ? sessionSeconds : 0,
      })
      return response
    }

    if (body.action === 'session') {
      try { await requireSession(store, session) }
      catch (error) {
        if (error instanceof Unauthorized) return reply({ signedIn: false })
        throw error
      }
      return reply({ signedIn: true, catalog: (await loadCatalog(store)).value })
    }
    await requireSession(store, session)
    if (body.action === 'read') return reply((await loadCatalog(store)).value)
    if (body.action === 'verifySite') {
      const proof = proofRequest.safeParse(body)
      if (!proof.success) return reply({ error: 'invalid' }, 400)
      const { current, revision, google, bing } = proof.data
      await authenticate(store, { action: 'confirm', current }, address, session)
      const updated = await updateVerification(store, { google, bing }, revision)
      refreshVerification()
      return reply(updated)
    }
    const parsed = editSchema.safeParse(body)
    if (!parsed.success) return reply({ error: 'invalid' }, 400)
    const edit = parsed.data
    const { catalog, publicChange } = await commitEdit(store, edit)
    if (edit.action === 'save') return reply(catalog.drafts[0])
    if (publicChange) {
      refreshJournal(publicChange)
      if (production) after(() => notifyArticleChange(publicChange))
    }
    return reply(catalog)
  } catch (error) {
    if (error instanceof Unauthorized) return reply({ error: 'unauthorized' }, 401)
    if (error instanceof Throttled) {
      const response = reply({ error: 'limited' }, 429)
      response.headers.set('Retry-After', '600')
      return response
    }
    if (error instanceof Conflict) return reply({ error: 'conflict' }, 409)
    if (error instanceof LimitExceeded) return reply({ error: 'size' }, 413)
    // Never send storage URLs, credential details, submitted text or stack traces to clients or logs.
    console.error('Journal request failed', error instanceof Error ? error.name : 'unknown')
    return reply({ error: 'unavailable' }, 503)
  }
}
