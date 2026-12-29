import { afterEach, describe, expect, it, vi } from 'vitest'
import { SITE_URL } from '@/lib/constants'
import { seedDocuments } from '@/lib/content/journal'
import { seedCatalog } from '../catalog'
import { auditPublished, checkHtml } from '../seo-live'
import { seoDirectory } from '../seo-score'

const image = '/opengraph-image/th/about'
const alt = 'The author'
const copy = { title: 'การออกแบบ & เว็บ', description: 'ตัวอย่างคำอธิบาย', image: { url: image, alt } }
const catalog = seedCatalog([seedDocuments().find(d => d.entry.status === 'published')!])
const [page, article] = seoDirectory([{ path: '/about', group: 'main', th: copy, en: copy }], [], catalog.articles).rows
const html = `<!doctype html><html lang="th"><head>
<title>การออกแบบ &amp; เว็บ</title>
<meta name="robots" content="index,follow">
<meta name="description" content="${copy.description}">
<link rel="canonical" href="${SITE_URL}/th/about">
<link rel="alternate" hreflang="th" href="${SITE_URL}/th/about">
<link rel="alternate" hreflang="en" href="${SITE_URL}/about">
<link rel="alternate" hreflang="x-default" href="${SITE_URL}/about">
<meta property="og:url" content="${SITE_URL}/th/about">
<meta property="og:title" content="${copy.title}">
<meta property="og:description" content="${copy.description}">
<meta property="og:image" content="${SITE_URL}${image}">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${copy.title}">
<meta name="twitter:description" content="${copy.description}">
<meta name="twitter:image" content="${SITE_URL}${image}">
<meta name="twitter:image:alt" content="${alt}">
</head><body>
<script type="application/ld+json">{"@graph":[{"@type":"WebSite"},{"@type":"Person"}]}</script>
<main><h1>หัวข้อ</h1></main></body></html>`
const failing = (source: string, header = '') => checkHtml(source, header, page, 'th', image)
  .filter(check => !check.ok).map(check => check.label)
const response = (body = html, type = 'text/html', status = 200) =>
  new Response(body, { status, headers: { 'Content-Type': type } })
const run = (path = image) => auditPublished(page, 'th', path, new AbortController().signal)

afterEach(() => { vi.unstubAllGlobals() })

describe('Studio public page inspection', () => {
  it('checks the server document before hydration including encoded titles', () => {
    expect(failing(html)).toEqual([])
    expect(failing(html, 'googlebot: NOINDEX, follow')).toEqual(['คำสั่งสำหรับบอต'])
    expect(failing(html.replace('index,follow', 'none'))).toEqual(['คำสั่งสำหรับบอต'])
    expect(failing(html.replace('</head>', '<meta name="Googlebot" content="NOINDEX"></head>')))
      .toEqual(['คำสั่งสำหรับบอต'])
  })

  it('reports mismatches separately, including extra tags, wrong language and malformed structured data', () => {
    expect(failing(html.replace('<title>', '<title>A</title><title>')
      .replace('name="description"', 'name="missing"').replace('หัวข้อ', ' ')
      .replace('rel="canonical"', 'rel="not-canonical"').replace('x-default', 'en')
      .replace('"@graph"', '???').replace('summary_large_image', 'summary')))
      .toEqual(['ชื่อใน HTML', 'คำอธิบายใน HTML', 'หัวข้อหลัก H1', 'Canonical', 'ภาษาและ hreflang',
        'ข้อมูล JSON-LD', 'Open Graph และ X'])
    expect(failing(html.replace('<main>', '<main><h1>second</h1>'))).toEqual(['หัวข้อหลัก H1'])
    expect(failing(html.replace('lang="th"', 'lang="en"'))).toEqual(['ภาษาและ hreflang'])
    expect(failing(html.replace('og:image:alt', 'og:image:missing'))).toEqual(['Open Graph และ X'])
    expect(failing(html.replace(SITE_URL + '/th/about', '/th/about'))).toEqual(['Canonical'])
    const graph = (source: string) => checkHtml(source, '', article, 'th', image).find(c => c.label === 'ข้อมูล JSON-LD')
    expect(graph(html)?.ok).toBe(false)
    expect(graph(html.replace('{"@type":"Person"}', '{"@type":["Person","BlogPosting"]}'))?.ok).toBe(true)
  })

  it('only requests anonymous same-origin public paths and checks the PNG header', async () => {
    const png = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 4, 176, 0, 0, 2, 118])
    const get = vi.fn().mockResolvedValueOnce(response())
      .mockResolvedValueOnce(new Response(png, { headers: { 'content-type': 'image/png' } }))
    vi.stubGlobal('fetch', get)
    const report = await run()
    expect(report.checks).toHaveLength(9)
    expect(report.checks.every(c => c.ok)).toBe(true)
    expect(get.mock.calls.map(c => c[0])).toEqual(['/th/about', image])
    for (const [, options] of get.mock.calls) {
      expect(options).toMatchObject({ credentials: 'omit', method: 'GET', mode: 'same-origin',
        redirect: 'manual', cache: 'no-store', referrerPolicy: 'no-referrer' })
      expect(options.body).toBeUndefined()
    }
  })

  it('does not fetch external links, private routes or URLs read from the document', async () => {
    const get = vi.fn(() => Promise.resolve(response(html.replace(SITE_URL + image, 'https://example.org/card'))))
    vi.stubGlobal('fetch', get)
    for (const path of ['//example.org/card', '/api/studio', '/share-card/../api/studio']) {
      expect((await run(path)).checks.filter(c => !c.ok)).toHaveLength(2)
    }
    await expect(auditPublished({ ...page, path: '/api/studio' }, 'th', image, new AbortController().signal))
      .rejects.toThrow('URL')
    expect(get).toHaveBeenCalledTimes(3)
  })

  it('retains HTML results when the image is missing, truncated or unavailable', async () => {
    const get = vi.fn()
    vi.stubGlobal('fetch', get)
    for (const card of [response('missing', 'text/plain', 404), response('bad', 'image/png'), undefined]) {
      get.mockResolvedValueOnce(response())
      if (card) get.mockResolvedValueOnce(card)
      else get.mockRejectedValueOnce(new TypeError('offline'))
      const result = await run()
      expect(result.checks.filter(c => !c.ok).map(c => c.label)).toEqual(['ภาพแชร์ PNG 1200 × 630'])
    }
  })

  it('does not score an error page or redirect as published content', async () => {
    const get = vi.fn().mockResolvedValueOnce(response('missing', 'text/html', 404))
      .mockResolvedValueOnce(response('{}', 'application/json')).mockResolvedValueOnce({ type: 'opaqueredirect' })
    vi.stubGlobal('fetch', get)
    await expect(run()).rejects.toThrow('404')
    await expect(run()).rejects.toThrow('HTML')
    await expect(run()).rejects.toThrow('เปลี่ยนเส้นทาง')
    expect(get).toHaveBeenCalledTimes(3)
  })
})
