import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { SITE_URL } from '@/lib/constants'
import { requireSession } from './auth'
import type { Storage } from './storage'

const scope = 'https://www.googleapis.com/auth/webmasters.readonly'
const callback = '/api/studio/google/callback'
const nonce = () => randomBytes(32).toString('base64url')
const hash = (text: string) => createHash('sha256').update(text).digest()
const cookie = (secure: boolean) => secure ? '__Host-studio-google' : 'studio-google-local'
export const searchSite = () => process.env.STUDIO_SEARCH_SITE || SITE_URL + '/'

export function googleClient() {
  const client_id = process.env.STUDIO_GOOGLE_CLIENT_ID
  const client_secret = process.env.STUDIO_GOOGLE_CLIENT_SECRET
  return client_id && client_secret ? { client_id, client_secret } : null
}

// Separate authenticated encryption contexts for the transient cookie and the private Blob.
function key(context: 'flow' | 'refresh') {
  const client = googleClient()
  if (!client) throw new Error('OAuth unavailable')
  return hash(JSON.stringify([context, client.client_id, client.client_secret]))
}

function seal(context: 'flow' | 'refresh', text: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(context), iv)
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}

function open(context: 'flow' | 'refresh', value: string) {
  const bytes = Buffer.from(value, 'base64url')
  const cipher = createDecipheriv('aes-256-gcm', key(context), bytes.subarray(0, 12))
  cipher.setAuthTag(bytes.subarray(12, 28))
  return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8')
}

export function startGoogle(session: string, origin: string, secure: boolean) {
  const client = googleClient()
  if (!client) return NextResponse.json({ error: 'disabled' }, { status: 503 })
  const state = nonce()
  const verifier = nonce()
  const params = new URLSearchParams({
    client_id: client.client_id, redirect_uri: origin + callback, scope, state,
    response_type: 'code', access_type: 'offline', prompt: 'consent select_account',
    code_challenge_method: 'S256', code_challenge: hash(verifier).toString('base64url'),
  })
  const response = NextResponse.json({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + params },
    { headers: { 'Cache-Control': 'private, no-store' } })
  // The normal Studio cookie stays SameSite=Strict. Only this one-time flow crosses sites.
  const flow = { state, verifier, session, origin, expires: Date.now() + 600000 }
  response.cookies.set(cookie(secure), seal('flow', JSON.stringify(flow)), {
    httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: 600,
  })
  return response
}

async function exchange(fields: Record<string, string>) {
  const client = googleClient()
  if (!client) throw new Error('OAuth unavailable')
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({ ...client, ...fields }),
  })
  if (!response.ok) throw new Error('OAuth failed')
  return z.object({ access_token: z.string().min(1), refresh_token: z.string().min(1).optional(),
    scope: z.string().optional() }).parse(await response.json())
}

export async function finishGoogle(store: Storage, request: import('next/server').NextRequest, secure: boolean) {
  // Next normalizes loopback IPs to localhost. Keep the original cookie host in dev.
  const host = request.headers.get('host') || request.nextUrl.host
  if (!secure && !/^(?:127\.0\.0\.1|localhost):[0-9]+$/.test(host))
    return new NextResponse(null, { status: 400 })
  const origin = secure ? SITE_URL : 'http://' + host
  const name = cookie(secure)
  const done = (status: string) => {
    const res = NextResponse.redirect(origin + '/studio?google=' + status, 303)
    res.headers.set('Cache-Control', 'private, no-store')
    res.headers.set('Referrer-Policy', 'no-referrer')
    res.cookies.set(name, '', { path: '/', httpOnly: true, sameSite: 'lax', secure, maxAge: 0 })
    return res
  }
  try {
    const flow = JSON.parse(open('flow', request.cookies.get(name)?.value || ''))
    const params = request.nextUrl.searchParams
    if (flow.origin !== origin || flow.expires <= Date.now() || flow.state !== params.get('state')) return done('expired')
    await requireSession(store, flow.session)
    const code = params.get('code')
    if (!code || params.has('error')) return done('cancelled')
    const prior = await store.read('google')
    const tokens = await exchange({ grant_type: 'authorization_code', code,
      code_verifier: flow.verifier, redirect_uri: origin + callback })
    if (!tokens.refresh_token || !tokens.scope?.split(' ').includes(scope)) return done('denied')
    const site = await fetch('https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(searchSite()), {
      headers: { Authorization: 'Bearer ' + tokens.access_token }, cache: 'no-store', signal: AbortSignal.timeout(10000),
    })
    if (!site.ok || !['siteOwner', 'siteFullUser', 'siteRestrictedUser'].includes((await site.json()).permissionLevel))
      return done('denied')
    await store.write('google', { encrypted: seal('refresh', tokens.refresh_token) }, prior?.etag ?? null)
    return done('connected')
  } catch {
    return done('failed')
  }
}

export async function readGoogle(store: Storage) {
  if (!googleClient()) return { status: 'disabled' as const }
  try {
    const row = await store.read('google')
    if (!row) return { status: 'available' as const }
    const { encrypted } = z.object({ encrypted: z.string().optional() }).parse(row.value)
    if (!encrypted) return { status: 'available' as const }
    const tokens = await exchange({ grant_type: 'refresh_token', refresh_token: open('refresh', encrypted) })
    return { status: 'connected' as const, access: tokens.access_token }
  } catch {
    return { status: 'expired' as const }
  }
}

export async function disconnectGoogle(store: Storage) {
  const row = await store.read('google')
  if (row) await store.write('google', {}, row.etag)
}
