import { generateKeyPairSync } from 'node:crypto'
import { afterEach, expect, test, vi } from 'vitest'
import { metrics } from '../metrics'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

test('no external requests before Google setup', async () => {
  vi.stubEnv('STUDIO_GOOGLE_EMAIL', '')
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  expect((await metrics()).errors).toHaveLength(1)
  expect(fetch).not.toHaveBeenCalled()
})

test('Google reports fail independently and omit credentials', async () => {
  const key = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' })
  vi.stubEnv('STUDIO_GOOGLE_EMAIL', 'sample@example.org')
  vi.stubEnv('STUDIO_GOOGLE_KEY', String(key))
  vi.stubEnv('STUDIO_GA_PROPERTY', '1234')
  let unavailable = false
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.startsWith('https://oauth2.')) return Response.json({ access_token: 'temporary-test-token' })
    if (url.includes('/webmasters/'))
      return unavailable
        ? new Response(null, { status: 403 })
        : Response.json({ rows: [{ keys: ['example'], clicks: 12 }] })
    return Response.json({ rows: [{ metricValues: [{ value: '35' }], dimensionValues: [{ value: '/th' }] }] })
  })
  const result = await metrics()
  expect(result.errors).toEqual([])
  expect(result.search?.terms?.[0].clicks).toBe(12)
  expect(result.analytics?.pages).toEqual([['/th', 35]])
  expect(JSON.stringify(result)).not.toMatch(/temporary-test-token|PRIVATE KEY/)
  unavailable = true
  const partial = await metrics()
  expect(partial.analytics?.users).toBe(35)
  expect(partial.errors).toHaveLength(1)
  expect(partial.search).toBeUndefined()
})

test.each(['date', 'page', 'query'])('preserves healthy search reports when %s fails', async (failed) => {
  const key = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' })
  vi.stubEnv('STUDIO_GOOGLE_EMAIL', 'sample@example.org')
  vi.stubEnv('STUDIO_GOOGLE_KEY', String(key))
  vi.stubEnv('STUDIO_GA_PROPERTY', '')
  vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
    if (url.startsWith('https://oauth2.')) return Response.json({ access_token: 'test' })
    const dimension = JSON.parse(String(options.body)).dimensions[0]
    return dimension === failed ? new Response(null, { status: 403 }) : Response.json({ rows: [] })
  })
  const result = await metrics()
  expect(result.search?.days).toEqual(failed === 'date' ? undefined : [])
  expect(result.search?.pages).toEqual(failed === 'page' ? undefined : [])
  expect(result.search?.terms).toEqual(failed === 'query' ? undefined : [])
  expect(result.errors.join()).toContain('Search Console ไม่ครบ')
})
