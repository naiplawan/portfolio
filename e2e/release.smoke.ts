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

test('the sitemap lists working English and Thai pages', async ({ request, baseURL }) => {
  test.setTimeout(90_000)
  const paths = await releasePaths(request, baseURL)
  for (let i = 0; i < paths.length; i += 3) {
    await Promise.all(paths.slice(i, i + 3).map(async path => {
      const response = await request.get(path, { maxRedirects: 0, timeout: 15_000 })
      expect(response.status(), path).toBe(200)
      const lang = path === '/th' || path.startsWith('/th/') ? 'th' : 'en'
      expect((await response.text()).includes(`<html lang="${lang}"`), `Language on ${path}`).toBe(true)
      await response.dispose()
    }))
  }
})

test('the share image and lab posters are served as images', async ({ request }) => {
  for (const path of ['/opengraph-image', '/assets/lab/lab.webp', '/assets/lab/lab-mobile.webp']) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(200)
    expect(response.headers()['content-type'], path).toMatch(path.endsWith('.webp') ? /^image\/webp/ : /^image\/png/)
    expect((await response.body()).length, path).toBeGreaterThan(0)
  }
})

test('both journal feeds and their article images match the public content', async ({ request, page, baseURL }) => {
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
    if (!paths.length) continue
    const image = await request.get('/journal-card/' + lang + '/' + paths[0].slice(index.length), { maxRedirects: 0 })
    expect(image.status()).toBe(200)
    expect(image.headers()['content-type']).toMatch(/^image\/png/)
    const file = await image.body()
    expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([1200, 630])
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
