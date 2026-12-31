// @vitest-environment node
import { createHash, randomBytes } from 'node:crypto'
import { NextRequest } from 'next/server'
import { afterEach, expect, test, vi } from 'vitest'
import { startGoogle, finishGoogle, disconnectGoogle, readGoogle } from '../google'
import { metrics } from '../metrics'
import { newOwner } from '../auth'
import type { Storage } from '../storage'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function setup() {
  vi.stubEnv('STUDIO_GOOGLE_CLIENT_ID', 'example')
  vi.stubEnv('STUDIO_GOOGLE_CLIENT_SECRET', randomBytes(32).toString('hex'))
  vi.stubEnv('STUDIO_GOOGLE_EMAIL', '')
  vi.stubEnv('STUDIO_GA_PROPERTY', '')
  const session = randomBytes(32).toString('base64url')
  const { owner } = newOwner()
  owner.sessions.push({ digest: createHash('sha256').update(session).digest('hex'), expires: Date.now() + 60000 })
  let saved: unknown
  const store: Storage = {
    async read(name) {
      const value = name === 'owner' ? owner : saved
      return value ? { value, etag: 'v1' } : null
    },
    async write(name, value) {
      expect(name).toBe('google')
      saved = value
    },
  }
  const start = startGoogle(session, 'http://localhost:3311', false)
  const cookie = start.cookies.get('studio-google-local')!
  const finish = (state: string) => finishGoogle(store, new NextRequest(
    'http://localhost:3311/api/studio/google/callback?code=sample&state=' + state,
    { headers: { cookie: cookie.name + '=' + cookie.value } },
  ), false)
  return { store, owner, start, finish, cookie, session }
}

test('only the active owner can complete the read-only Search Console flow', async () => {
  const { store, owner, start, finish, cookie, session } = setup()
  const url = new URL((await start.json()).url)
  const state = url.searchParams.get('state')!
  const scope = 'https://www.googleapis.com/auth/webmasters.readonly'
  expect(url.searchParams.get('scope')).toBe(scope)
  expect(url.searchParams.get('code_challenge_method')).toBe('S256')
  expect(cookie.httpOnly).toBe(true)
  expect(cookie.value).not.toContain(session)
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  expect((await finish('wrong')).headers.get('location')).toContain('google=expired')
  owner.sessions.length = 0
  expect((await finish(state)).headers.get('location')).toContain('google=failed')
  expect(fetch).not.toHaveBeenCalled()
  expect(await store.read('google')).toBeNull()
})

test('checks the property before replacing encrypted tokens and keeps reports free of credentials', async () => {
  const { store, start, finish } = setup()
  const params = new URL((await start.json()).url).searchParams
  const scope = params.get('scope')
  let allowed = false
  vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
    if (url.includes('oauth2.googleapis.com')) {
      const body = options.body as URLSearchParams
      if (body.has('code')) {
        expect(createHash('sha256').update(body.get('code_verifier')!).digest('base64url')).toBe(params.get('code_challenge'))
      } else expect(body.get('refresh_token')).toBe('private-refresh')
      return Response.json({ access_token: 'private-access', refresh_token: 'private-refresh', scope })
    }
    if (url.endsWith('/searchAnalytics/query')) return Response.json({ rows: [] })
    return Response.json({ permissionLevel: allowed ? 'siteOwner' : 'siteUnverifiedUser' })
  })
  const state = params.get('state')!
  expect((await finish(state)).headers.get('location')).toContain('google=denied')
  expect(await store.read('google')).toBeNull()
  allowed = true
  expect((await finish(state)).headers.get('location')).toContain('google=connected')
  expect(JSON.stringify(await store.read('google'))).not.toContain('private-refresh')
  const data = await metrics(store)
  expect(data.google).toBe('connected')
  expect(data.search?.pages).toEqual([])
  expect(JSON.stringify(data)).not.toContain('private-')
  await disconnectGoogle(store)
  expect((await readGoogle(store)).status).toBe('available')
})

test('local cancellation returns to the exact loopback host that started the flow', async () => {
  const { store, session } = setup()
  const origin = 'http://127.0.0.1:3377'
  const start = startGoogle(session, origin, false)
  const state = new URL((await start.json()).url).searchParams.get('state')
  const cookie = start.cookies.get('studio-google-local')!
  const request = new NextRequest('http://localhost:3377/api/studio/google/callback?error=access_denied&state=' + state,
    { headers: { host: '127.0.0.1:3377', cookie: cookie.name + '=' + cookie.value } })
  expect((await finishGoogle(store, request, false)).headers.get('location')).toBe(origin + '/studio?google=cancelled')
})
