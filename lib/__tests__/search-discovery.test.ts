// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { GET as ownershipProof } from '@/app/indexnow.txt/route'
import { contentFor } from '@/lib/content'
import { serviceParams, serviceFor, servicePath } from '@/lib/content/services'
import { articleUpdates, indexNowKey, notifyArticleChange, submitIndexNow } from '@/lib/indexnow'
import { serviceCatalog, serviceGraph } from '@/lib/service-schema'
import { homeMetadata, SCHEMA_IDS } from '@/lib/seo'
import { proofRequest, verificationValue } from '@/lib/studio/verification'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('localized discovery and visible answers', () => {
  it('links each English service to the same Thai slug, real work and the same author', () => {
    const paths = serviceParams().map(item => item.slug).sort()
    expect(contentFor('th').services.offers.map(item => item.slug).sort()).toEqual(paths)
    for (const locale of ['en', 'th'] as const) {
      const items = serviceCatalog(locale).mainEntity.itemListElement
      expect(items).toHaveLength(paths.length)
      for (const slug of paths) {
        const service = serviceFor(slug, locale)!
        const graph = serviceGraph(service, locale)
        expect(new URL(graph.url).pathname).toBe(servicePath(service, locale))
        expect(graph.mainEntity.provider['@id']).toBe(SCHEMA_IDS.person)
        expect(items.some(item => item.itemOffered['@id'] === graph.mainEntity['@id'])).toBe(true)
        expect(graph.mentions.map(item => item.acceptedAnswer.text)).toEqual(service.questions.map(q => q.answer))
        expect(new Set(service.guides).size).toBe(service.guides.length)
        expect(service.exampleHref).toBe(serviceFor(slug, 'en')!.exampleHref)
        expect([...service.guides].sort()).toEqual([...serviceFor(slug, 'en')!.guides].sort())
        if (service.exampleHref.startsWith('/projects/')) {
          expect(readFileSync('content' + service.exampleHref + '.json', 'utf8').length).toBeGreaterThan(0)
        }
      }
    }
  })

  it('only accepts public verification values and preserves existing host tags', () => {
    const google = 'test-verify-code-0123456789'
    const bing = '11223344556677889900AABBCCDDEEFF'
    expect(verificationValue('google', '<meta name="google-site-verification" content="' + google + '" />')).toBe(google)
    expect(verificationValue('bing', '<meta name="msvalidate.01" content="' + bing + '">')).toBe(bing)
    expect(verificationValue('google', '<meta name="msvalidate.01" content="' + bing + '">')).toBeNull()
    expect(verificationValue('google', '<script>alert(1)</script>')).toBeNull()
    expect(verificationValue('bing', '  ')).toBe('')
    const data = { action: 'verifySite', current: 'test', google, bing, revision: null }
    expect(proofRequest.safeParse(data).success).toBe(true)
    expect(proofRequest.safeParse({ ...data, google: '<meta name="x" />' }).success).toBe(false)
    expect(proofRequest.safeParse({ ...data, attribute: 'noindex' }).success).toBe(false)
    vi.stubEnv('GOOGLE_VERIFICATION_CODE', 'existing')
    vi.stubEnv('BING_VERIFICATION_CODE', bing)
    for (const locale of ['en', 'th'] as const) {
      const tags = homeMetadata(locale, { google, bing }).verification
      expect(tags?.google).toEqual(['existing', google])
      expect(tags?.other?.['msvalidate.01']).toEqual([bing])
    }
  })
})

describe('IndexNow submission', () => {
  it('serves the same ownership key used for canonical URL updates', async () => {
    const proof = ownershipProof()
    expect(proof.headers.get('Content-Type')).toContain('text/plain')
    expect(await proof.text()).toBe(indexNowKey)
    expect(indexNowKey).toMatch(/^[a-f0-9]{32}$/)
    const fetch = vi.fn(async (_url: string, _opts: RequestInit) => new Response(null, { status: 202 }))
    vi.stubGlobal('fetch', fetch)
    const paths = articleUpdates('two-languages')
    await expect(submitIndexNow([...paths, ...paths])).resolves.toBe(202)
    const [target, options] = fetch.mock.calls[0]
    expect(target).toBe('https://api.indexnow.org/indexnow')
    expect(options.method).toBe('POST')
    const payload = JSON.parse(String(options.body))
    expect(payload.urlList).toEqual(['/journal/two-languages','/th/journal/two-languages','/journal','/th/journal']
      .map(path => 'https://rachaphol.vercel.app' + path))
    expect(payload.keyLocation).toBe('https://rachaphol.vercel.app/indexnow.txt')
    expect(payload.key).toBe(indexNowKey)
  })

  it('does not notify from previews and never forwards an arbitrary URL or private route', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    vi.stubEnv('VERCEL_ENV', 'preview')
    await notifyArticleChange('unlisted')
    expect(() => articleUpdates('../studio')).toThrow()
    for (const path of ['/api/studio', '/studio', '//example.org', '/journal?draft=4', '/th/studio', '/journal/draft#setup']) {
      await expect(submitIndexNow([path])).rejects.toThrow()
    }
    expect(fetch).not.toHaveBeenCalled()
  })

  it('handles an unavailable search engine after the publication has committed', async () => {
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 503 })))
    const log = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await expect(notifyArticleChange('updated')).resolves.toBeUndefined()
    expect(log).toHaveBeenCalledOnce()
  })
})
