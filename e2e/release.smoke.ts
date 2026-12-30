import { expect, test, type APIRequestContext } from '@playwright/test'
import { publicPaths } from './public-paths'

const revision = process.env.EXPECTED_REVISION

// These tests also run on the public domain. Keep all requests same-origin and read-only.
test.beforeEach(async ({ context, baseURL }) => {
  await context.route('**/*', route => {
    const request = route.request()
    const url = new URL(request.url())
    return url.origin === baseURL && request.method() === 'GET' && !url.pathname.startsWith('/_vercel/')
      ? route.continue()
      : route.abort()
  })
})

for (const th of [false, true]) {
  const path = th ? '/th' : '/'
  test(`${path} serves the release and its interactive lab`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize(th ? { width: 390, height: 844 } : { width: 1440, height: 900 })
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    if (revision) expect(response?.headers()['x-portfolio-revision'], 'Deployed commit').toBe(revision)
    await expect(page.locator('html')).toHaveAttribute('lang', th ? 'th' : 'en')
    await expect(page.locator('main h1')).toBeVisible()

    const canvas = page.locator('.lab-explorer canvas[data-ready]')
    await expect(canvas).toBeVisible({ timeout: 15_000 })
    await canvas.press('ArrowLeft')
    await expect(canvas).toHaveAttribute('aria-valuenow', '345')
    await page.getByRole('button', { name: th ? 'ขยายห้องแล็บ' : 'Expand lab' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'DNA', exact: true }).click()
    await expect(dialog.locator('.lab-stage')).toHaveAttribute('data-scene', 'dna')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(errors).toEqual([])
  })
}

// Studio can add or archive an article without a code change. Verify the live bilingual
// catalogue against the feeds, while static portfolio pages still follow the repository.
async function releasePaths(request: APIRequestContext, baseURL?: string) {
  const xml = await request.get('/sitemap.xml', { maxRedirects: 0 })
  expect(xml.status()).toBe(200)
  const urls = [...(await xml.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(match => new URL(match[1]))
  const paths = urls.map(url => url.pathname)
  const journal = /^\/(?:th\/)?journal\/[a-z0-9]+(?:-[a-z0-9]+)*$/
  expect(new Set(paths).size).toBe(paths.length)
  expect(paths.filter(p => !journal.test(p)).sort()).toEqual(publicPaths.filter(p => !journal.test(p)).sort())
  const english = paths.filter(p => p.startsWith('/journal/'))
  const thai = paths.filter(p => p.startsWith('/th/journal/'))
  expect(thai.sort()).toEqual(english.map(path => '/th' + path).sort())
  if (baseURL?.startsWith('https:')) expect(urls.every(url => url.origin === baseURL)).toBe(true)
  else expect([...paths].sort()).toEqual([...publicPaths].sort())
  return paths
}

test('all sitemap pages include localized metadata and readable social images for link previews', async ({ request, page, baseURL }) => {
  test.setTimeout(120_000)
  const paths = await releasePaths(request, baseURL)
  const cards = new Set<string>()
  const anchors = new Map<string,Set<string>>()
  const links: { from:string; path:string; hash:string }[] = []
  const options = { maxRedirects: 0, timeout: 15_000, headers: { 'User-Agent': 'facebookexternalhit/1.1' } }
  for (let i = 0; i < paths.length; i += 3) {
    await Promise.all(paths.slice(i, i + 3).map(async path => {
      const response = await request.get(path, options)
      expect(response.status(), path).toBe(200)
      const lang = path === '/th' || path.startsWith('/th/') ? 'th' : 'en'
      // Parse the HTTP response itself. There is no hydration or client-side rewriting here.
      const result = await page.evaluate(html => {
        const doc = new DOMParser().parseFromString(html, 'text/html')
        const url = (selector: string, attribute = 'href') => {
          const nodes = doc.querySelectorAll(selector)
          if (nodes.length !== 1 || !doc.head.contains(nodes[0])) return ''
          return nodes[0].getAttribute(attribute) || ''
        }
        const og = (key: string) => url('meta[property="og:' + key + '"]', 'content')
        const twitter = (key: string) => url('meta[name="twitter:' + key + '"]', 'content')
        const graphs = [...doc.querySelectorAll('script[type="application/ld+json"]')]
          .flatMap(node => {
            const value = JSON.parse(node.textContent!)
            return value['@graph'] || [value]
          })
        const service = graphs.find(node => node.mainEntity?.['@type'] === 'Service')
        const faq = graphs.find(node => node['@type'] === 'FAQPage')
        const article = graphs.find(node => node['@type'] === 'BlogPosting')
        const questions = service?.mentions ?? faq?.mainEntity ?? []
        const clean = (text?: string | null) => text?.replace(/\s+/g, ' ').trim()
        const matches = questions.every((q: { url: string; name: string; acceptedAnswer: { text: string } }) => {
          const node = doc.getElementById(new URL(q.url).hash.slice(1))
          return !!node && clean(node.querySelector('h3,summary')?.textContent) === clean(q.name) &&
            clean(node.querySelector('p')?.textContent) === clean(q.acceptedAnswer.text)
        })
        return {
          anchors: [...doc.querySelectorAll('[id]')].map(node => node.id),
          links: [...doc.querySelectorAll('a[href]')].map(a => a.getAttribute('href')!),
          answers: matches && questions.length > 0,
          service: service?.mainEntity?.provider?.['@id'],
          abstractMatches: !!article?.abstract && clean(article.abstract) === clean(doc.querySelector('#answer p')?.textContent),
          lang: doc.documentElement.lang, title: doc.title, headings: doc.querySelectorAll('main h1').length,
          description: url('meta[name=description]', 'content'),
          manifest: url('link[rel=manifest]'), titleCount: doc.head.querySelectorAll('title').length,
          ogTitle: og('title'), ogDescription: og('description'), ogType: og('type'),
          locale: og('locale'), alternateLocale: og('locale:alternate'),
          card: og('image'), alt: og('image:alt'), imageType: og('image:type'),
          width: og('image:width'), height: og('image:height'),
          twitter: [twitter('card'), twitter('title'), twitter('description'), twitter('image'), twitter('image:alt')],
          articleImage: article?.image, author: url('meta[property="article:author"]', 'content'),
          published: url('meta[property="article:published_time"]', 'content'), articleDate: article?.datePublished,
          canonical: url('link[rel=canonical]'), en: url('link[hreflang=en]'), th: url('link[hreflang=th]'),
          languageLink: doc.querySelector('nav a[hreflang]')?.getAttribute('href'),
          sectionGuide: !!doc.querySelector('nav .section-guide'),
          fallback: url('link[hreflang=x-default]'), social: og('url'),
          blocked: [...doc.querySelectorAll('meta[name=robots],meta[name=googlebot]')].some(n =>
            /noindex|nosnippet/.test(n.getAttribute('content') || '')),
          types: graphs.map(node => node['@type']),
        }
      }, await response.text())
      const english = lang === 'en' ? path : path.slice(3) || '/'
      const origin = baseURL?.startsWith('https:') ? baseURL : new URL(result.canonical).origin
      const href = (input: string) => new URL(input).href
      expect(result.lang, path).toBe(lang)
      expect(result.headings, path).toBe(1)
      expect(result.titleCount, path).toBe(1)
      expect(result.title.trim(), path).toBeTruthy()
      expect(result.description.trim(), path).toBeTruthy()
      expect(result.blocked, path).toBe(false)
      expect(response.headers()['x-robots-tag'] || '', path).not.toMatch(/noindex|nosnippet/i)
      expect(result.manifest, path).toBe(lang === 'th' ? '/th/manifest.json' : '/manifest.json')
      expect([result.locale, result.alternateLocale], path).toEqual(lang === 'th' ? ['th_TH', 'en_US'] : ['en_US', 'th_TH'])
      const type = english === '/' || english === '/about' ? 'profile' : english.startsWith('/journal/') ? 'article' : 'website'
      expect(result.ogType, path).toBe(type)
      expect(result.ogTitle.trim(), path).toBeTruthy()
      expect(result.ogDescription.trim(), path).toBeTruthy()
      // Studio can publish distinct social copy. The original seed still follows the search copy.
      if (!baseURL?.startsWith('https:')) {
        expect([result.ogTitle, result.ogDescription], path).toEqual([result.title, result.description])
      }
      expect(result.alt.trim(), path).toBeTruthy()
      expect([result.imageType, result.width, result.height], path).toEqual(['image/png', '1200', '630'])
      expect(result.twitter, path).toEqual(['summary_large_image', result.ogTitle, result.ogDescription, result.card, result.alt])
      expect(href(result.canonical), path).toBe(origin + path)
      expect(href(result.social), path).toBe(origin + path)
      expect(href(result.en), path).toBe(origin + english)
      expect(href(result.fallback), path).toBe(origin + english)
      expect(href(result.th), path).toBe(origin + '/th' + (english === '/' ? '' : english))
      expect(result.languageLink, path).toBe(new URL(lang === 'en' ? result.th : result.en).pathname)
      anchors.set(path, new Set(result.anchors))
      for (const raw of result.links) {
        const link = new URL(raw, origin + path)
        if (link.origin === origin && !/\.[a-z0-9]+$/i.test(link.pathname)) {
          links.push({from:path, path:link.pathname, hash:decodeURIComponent(link.hash.slice(1))})
        }
      }
      expect(result.sectionGuide, path).toBe(english === '/')
      expect(result.types, path).toEqual(expect.arrayContaining(['Person', 'WebSite']))
      if (english !== '/') expect(result.types, path).toContain('BreadcrumbList')
      if (english === '/') expect(result.types, path).toContain('FAQPage')
      if (english === '/about') expect(result.types, path).toContain('ProfilePage')
      if (english === '/services') expect(result.types, path).toContain('CollectionPage')
      if (english === '/' || english.startsWith('/services/')) expect(result.answers, path).toBe(true)
      if (english.startsWith('/services/')) expect(result.service, path).toBe(origin + '/#person')
      if (english.startsWith('/journal/')) {
        expect(result.types, path).toContain('BlogPosting')
        expect(result.abstractMatches, path).toBe(true)
        expect(result.articleImage, path).toBe(result.card)
        expect(result.author, path).toBe(origin + (lang === 'th' ? '/th/about' : '/about'))
        expect(result.published, path).toBe(result.articleDate)
      }
      const card = new URL(result.card)
      expect(card.origin, path).toBe(origin)
      expect(card.hash, path).toBe('')
      expect(cards.has(card.href), path + ' reuses an image URL').toBe(false)
      cards.add(card.href)
      // Request the exact URL a crawler receives, including the article image revision.
      const image = await request.get(card.pathname + card.search, options)
      expect(image.status(), path).toBe(200)
      expect(image.headers()['content-type'], path).toMatch(/^image\/png/)
      const file = await image.body()
      expect(file.subarray(0, 8).toString('hex'), path).toBe('89504e470d0a1a0a')
      expect([file.readUInt32BE(16), file.readUInt32BE(20)], path).toEqual([1200, 630])
      await image.dispose()
      await response.dispose()
    }))
  }
  // Uploaded project images are link targets but do not belong in the page sitemap.
  for (const path of new Set(links.map(link => link.path).filter(path => /^\/media\/[a-f0-9]{24}$/.test(path)))) {
    const image = await request.head(path, options)
    expect(image.status(), path).toBe(200)
    expect(image.headers()['content-type'], path).toMatch(/^image\/png/)
    await image.dispose()
    anchors.set(path, new Set())
  }
  const broken = links.filter(link => !anchors.has(link.path) || (link.hash && !anchors.get(link.path)?.has(link.hash)))
  expect(broken, 'Internal links and fragment targets').toEqual([])
})

test('previous home links redirect to the canonical URL in each language', async ({ request, baseURL }) => {
  for (const prefix of ['', '/th']) {
    const response = await request.get(prefix + '/index?ref=share', { maxRedirects: 0 })
    expect(response.status()).toBe(308)
    const target = new URL(response.headers().location, baseURL)
    expect(target.href).toBe(baseURL + (prefix || '/') + '?ref=share')
  }
})

test('app manifests preserve the language of the page, start URL and shortcuts', async ({ request }) => {
  for (const prefix of ['', '/th']) {
    const response = await request.get(prefix + '/manifest.json', { maxRedirects: 0 })
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toMatch(/^application\/manifest\+json/)
    const manifest = await response.json()
    expect(manifest.lang).toBe(prefix ? 'th-TH' : 'en-US')
    expect(response.headers()['content-language']).toBe(manifest.lang)
    expect(manifest.start_url).toBe(prefix || '/')
    expect(manifest.shortcuts.map((item: { url: string }) => item.url)).toEqual([prefix + '/projects', prefix + '/contact'])
  }
})

test('the lab posters are served as images', async ({ request }) => {
  for (const path of ['/assets/lab/lab.webp', '/assets/lab/lab-mobile.webp']) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(200)
    expect(response.headers()['content-type'], path).toMatch(/^image\/webp/)
    expect((await response.body()).length, path).toBeGreaterThan(0)
  }
})

test('both journal feeds match the public content', async ({ request, page, baseURL }) => {
  const sitemap = await releasePaths(request, baseURL)
  for (const lang of ['en', 'th']) {
    const index = (lang === 'th' ? '/th' : '') + '/journal/'
    const response = await request.get(index + 'feed.xml', { maxRedirects: 0 })
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('application/rss+xml')
    const feed = await page.evaluate(xml => {
      const tree = new DOMParser().parseFromString(xml, 'application/xml')
      return {
        error: tree.querySelector('parsererror')?.textContent,
        lang: tree.querySelector('channel > language')?.textContent,
        urls: [...tree.querySelectorAll('item > link')].map(item => item.textContent!),
      }
    }, await response.text())
    expect(feed.error).toBeUndefined()
    expect(feed.lang).toBe(lang)
    const paths = feed.urls.map(url => new URL(url).pathname)
    expect([...paths].sort()).toEqual(sitemap.filter(p => p.startsWith(index)).sort())
    if (baseURL?.startsWith('https:')) expect(feed.urls.every(url => new URL(url).origin === baseURL)).toBe(true)
  }
})

test('Studio keeps the owner catalog private on the public domain', async ({ request, baseURL }) => {
  const studio = await request.get('/studio', { maxRedirects: 0 })
  expect(studio.status()).toBe(200)
  expect(await studio.text()).toMatch(/name="robots" content="noindex/)
  // These POST operations only inspect the signed-out session. Never submit credentials here.
  const read = (action: 'session' | 'read') => request.post('/api/studio', {
    data: { action }, maxRedirects: 0,
    headers: { Origin: baseURL!, 'Sec-Fetch-Site': 'same-origin', 'X-Journal-Studio': '1' },
  })
  const session = await read('session')
  expect(session.headers()['cache-control']).toContain('no-store')
  if (baseURL?.startsWith('https:')) {
    expect(session.status()).toBe(200)
    expect(await session.json()).toEqual({ signedIn: false })
    expect((await read('read')).status()).toBe(401)
  } else {
    expect(session.status()).toBe(404)
  }
})

test('localized discovery profiles and IndexNow proof are publicly readable', async ({ request, baseURL }) => {
  const paths = await releasePaths(request, baseURL)
  const robots = await request.get('/robots.txt', { maxRedirects: 0 })
  expect(robots.status()).toBe(200)
  const directives = await robots.text()
  expect(directives).toMatch(/^Allow: \/$/m)
  for (const agent of ['*', 'Googlebot', 'Bingbot', 'OAI-SearchBot']) {
    expect(directives).toContain('User-agent: ' + agent)
  }
  for (const name of ['studio', 'api/', 'keystatic']) expect(directives).toContain('Disallow: /' + name)
  if (baseURL?.startsWith('https:')) expect(directives).toContain('Sitemap: ' + baseURL + '/sitemap.xml')
  const proof = await request.get('/indexnow.txt', { maxRedirects: 0 })
  expect(proof.status()).toBe(200)
  expect(proof.headers()['content-type']).toContain('text/plain')
  expect(await proof.text()).toMatch(/^[a-f0-9]{32}$/)
  for (const prefix of ['', '/th']) {
    const profile = await request.get(prefix + '/llms.txt', { maxRedirects: 0 })
    expect(profile.status()).toBe(200)
    expect(profile.headers()['content-language']).toBe(prefix ? 'th' : 'en')
    const text = await profile.text()
    for (const path of paths.filter(path => ['services', 'journal', 'projects'].some(type => path.startsWith(prefix + '/' + type + '/')))) {
      expect(text.includes(path + ')'), path).toBe(true)
    }
    expect(text).not.toContain('/api/studio')
  }
})
