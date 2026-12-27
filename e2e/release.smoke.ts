import { expect, test } from '@playwright/test'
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

test('the sitemap lists working English and Thai pages', async ({ request, baseURL }) => {
  test.setTimeout(90_000)
  const xml = await request.get('/sitemap.xml', { maxRedirects: 0 })
  expect(xml.status()).toBe(200)
  const urls = [...(await xml.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(match => new URL(match[1]))
  const paths = urls.map(url => url.pathname)
  expect(paths.sort()).toEqual([...publicPaths].sort())
  if (baseURL?.startsWith('https:')) expect(urls.every(url => url.origin === baseURL)).toBe(true)

  for (let i = 0; i < publicPaths.length; i += 3) {
    await Promise.all(publicPaths.slice(i, i + 3).map(async path => {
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
