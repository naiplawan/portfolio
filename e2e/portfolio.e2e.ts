import { expect, test } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { publicPaths } from './public-paths'

const mobile = { width: 390, height: 844 }

test.beforeEach(async ({ context, baseURL }) => {
  // Never send mail or analytics from a browser test, even with a configured build.
  await context.route('**/*', (route) =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort()
  )
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: mobile })

  for (const th of [false, true]) {
    const prefix = th ? '/th' : ''
    test(`every ${th ? 'Thai' : 'English'} page loads, including the contact fallback, menu and table`, async ({ page }) => {
      test.setTimeout(90000)
      for (const path of publicPaths.filter(p => p.startsWith('/th') === th)) {
        expect((await page.goto(path))?.status()).toBe(200)
        await expect(page.locator('main h1')).toBeVisible()
        await expect(page.locator('html')).toHaveAttribute('lang', th ? 'th' : 'en')
      }
      if (await page.locator('form').count()) {
        await expect(page.locator('form')).toHaveAttribute('method', 'post')
        await expect(page.getByRole('button', { name: th ? 'ส่งข้อความ' : 'Send message' })).toBeDisabled()
        await expect(page.locator('aside a[href^="mailto:"]')).toBeVisible()
      } else {
        await expect(page.locator('main a.primary-link[href^="mailto:"]')).toBeVisible()
        await expect(page.getByRole('button', { name: th ? 'คัดลอกอีเมล' : 'Copy email' })).toHaveCount(0)
      }
      await page.locator('nav summary').click()
      await page.locator('nav details').getByRole('link', { name: th ? 'เกี่ยวกับผม' : 'About' }).click()
      await expect(page).toHaveURL(prefix + '/about')
      await page.goto(prefix || '/')
      await expect(page.locator('#project-perd-wai .preview-window')).toHaveAttribute('href', /image.png$/)
      await page.locator('#project-perd-wai a[href="' + prefix + '/projects/perd-wai"]').first().click()
      await page.locator('#playground summary').click()
      await expect(page.locator('#playground tbody tr')).toHaveCount(7)
      await expect(page.locator('#playground table')).toBeVisible()
    })
  }
})

test('contact remains usable when the browser blocks local storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage unavailable', 'SecurityError') },
    })
  })
  await page.goto('/contact')
  await page.locator('nav button[aria-label]').waitFor()
  await expect(page.locator('main a[href^="mailto:"]').first()).toBeVisible()
  if (await page.locator('main form').count()) {
    await expect(page.getByRole('button', { name: 'Send message' })).toBeEnabled()
  } else {
    await expect(page.getByRole('button', { name: 'Copy email' })).toBeVisible()
  }
})

test('the disabled editor and its API return real 404s', async ({ request }) => {
  for (const path of ['/keystatic', '/keystatic/collection/projects', '/api/keystatic/tree']) {
    expect((await request.get(path)).status()).toBe(404)
  }
})

test('legacy privacy links serve the same bilingual document', async ({ request }) => {
  const policy = await request.get('/vinly-fold/privacy/index.html')
  expect(policy.ok()).toBe(true)
  expect(await policy.text()).toContain('<section lang="th">')
  for (const path of ['/vinly-fold/privacy', '/vinly-fold/privacy/']) {
    const response = await request.get(path)
    expect(response.ok()).toBe(true)
    expect(await response.text()).toBe(await policy.text())
  }
})

test('case studies wait for intent and prefetch the focused project before navigation', async ({ page }) => {
  const path = '/projects/perd-wai'
  const requested = new Set<string>()
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.pathname.startsWith('/projects/') && request.headers().rsc) requested.add(url.pathname)
  })
  await page.goto('/projects', { waitUntil: 'networkidle' })
  const story = page.getByRole('navigation', { name: 'Case studies' }).locator(`a[href="${path}"]`)
  await expect(story).toBeVisible()
  expect(requested.size).toBe(0)
  await story.focus()
  await expect.poll(() => [...requested]).toEqual([path])
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(path)
  await expect(page.locator('main h1')).toBeVisible()
})

test('first Tab exposes the skip link above the fixed header', async ({ page }) => {
  await page.goto('/')
  await page.locator('nav button[aria-label]').waitFor()
  const skip = page.getByRole('link', { name: 'Skip to main content' })
  await page.keyboard.press('Tab')
  await expect(skip).toBeFocused()
  await skip.click({ trial: true })
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
})

test('Back closes the mobile menu and releases the page', async ({ page }) => {
  await page.setViewportSize(mobile)
  await page.goto('/')
  const menu = page.getByRole('button', { name: 'Menu' })
  await menu.click()
  await page.locator('#mobile-menu a[href="/about"]').click()
  await expect(page).toHaveURL('/about')
  await menu.click()
  await expect(page.locator('main')).toHaveAttribute('inert', '')
  await page.goBack()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('main')).not.toHaveAttribute('inert')
  await expect(page.locator('body')).not.toHaveCSS('overflow-y', 'hidden')
})

test('changing motion preferences keeps art and links visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.getByRole('button', { name: /replay/i })).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.getByRole('button', { name: /replay/i })).toHaveCount(0)
  await expect(page.locator('svg[data-motion-pending]')).toBeVisible()
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto')
  await expect(page.locator('.capability').first()).toHaveCSS('clip-path', 'none')
})

for (const path of publicPaths) {
  test(`${path} has no detected accessibility violations or horizontal overflow`, async ({ page }) => {
    await page.setViewportSize(mobile)
    await page.goto(path)
    await page.locator('nav button[aria-label]').waitFor()
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', path.startsWith('/th') ? '/th/manifest.json' : '/manifest.json')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([])
  })
}

test('sitemap, canonicals and alternate links describe every language pair', async ({ request, page }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => new URL(match[1]).pathname)
  expect(paths.sort()).toEqual([...publicPaths].sort())
  expect(xml.match(/hreflang="(th|en|x-default)"/g)).toHaveLength(publicPaths.length * 3)
  for (const path of ['/th', '/th/projects/perd-wai', publicPaths.find(path => path.startsWith('/th/journal/')) ?? '/th/journal']) {
    await page.goto(path)
    const [canonical, en, th] = await Promise.all(['link[rel=canonical]', 'link[hreflang=en]', 'link[hreflang=th]']
      .map(selector => page.locator(selector).getAttribute('href')))
    expect(new URL(canonical!).pathname).toBe(path)
    expect(new URL(en!).pathname).toBe(path.slice(3) || '/')
    expect(new URL(th!).pathname).toBe(path)
  }
})

test('switching language keeps the current project, fragment and meeting subject', async ({ page }) => {
  await page.goto('/projects/perd-wai#playground')
  await page.locator('nav button[aria-label]').waitFor()
  await page.locator('a[hreflang=th]').click()
  await expect(page).toHaveURL('/th/projects/perd-wai#playground')
  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  await expect(page.getByRole('slider', { name: 'ยอดขายต่อวัน' })).toBeVisible()
  await page.goto('/th/booking')
  await page.getByRole('link', { name: /30 นาที/ }).click()
  const emailLink = page.locator('main a[href^="mailto:"]').first()
  await expect(emailLink).toHaveAttribute('href', /\?subject=/)
  expect(decodeURIComponent((await emailLink.getAttribute('href'))!)).toContain('30 นาที')
  if (await page.locator('#message').count()) await expect(page.locator('#message')).toHaveValue(/30 นาที/)
  await page.locator('a[hreflang=en]').click()
  await expect(page).toHaveURL(/\/contact\?subject=/)
  await expect(emailLink).toHaveAttribute('href', /\?subject=/)
  expect(decodeURIComponent((await emailLink.getAttribute('href'))!)).toContain('30 นาที')
  if (await page.locator('#message').count()) await expect(page.locator('#message')).toHaveValue(/30 นาที/)
})

test('mobile hero makes the first real, decoded screenshot visible immediately', async ({ page }) => {
  await page.setViewportSize(mobile)
  for (const path of ['/', '/th']) {
    await page.goto(path)
    const first = page.locator('#projects .preview-window img').first()
    const top = await first.evaluate(async (element: HTMLImageElement) => {
      await document.fonts.ready
      await element.decode()
      return element.getBoundingClientRect().top
    })
    expect(top).toBeGreaterThan(0)
    expect(top).toBeLessThan(675)
    await expect(page.locator('.intro-links a')).toHaveCount(3)
    await expect(page.locator('.intro-links a[download]')).toHaveAttribute('href', /\.pdf$/)
  }
})

test('the chosen theme survives a language change and reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.setViewportSize(mobile)
  await page.goto('/journal')
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await page.locator('a[hreflang=th]').click()
  await expect(page).toHaveURL('/th/journal')
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await page.getByRole('button', { name: 'เปลี่ยนเป็นโหมดสว่าง' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'เปลี่ยนเป็นโหมดมืด' })).toBeVisible()
  await expect(page.locator('html')).toHaveClass(/\blight\b/)
})

test('project crops, modal zoom and keyboard return work on mobile', async ({ page }) => {
  await page.setViewportSize(mobile)
  await page.goto('/')
  for (const [slug, alt] of [['perd-wai', 'Inputs'], ['layer-3d', 'Close-up'], ['cafe-nme', 'Cart']]) {
    const preview = page.locator('#project-' + slug + ' figure')
    const image = preview.locator('.preview-window img')
    const toggle = preview.getByRole('group').getByRole('button', { pressed: false })
    await toggle.click()
    await expect(image).toHaveAttribute('alt', new RegExp(alt))
    const button = preview.getByRole('link', { name: /Full view/ })
    await button.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Zoom image' }).click()
    expect(await dialog.locator('.screenshot-scroll').evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(button).toBeFocused()
  }
})

test('sliders update the plot, balance, break-even and table and reset together', async ({ page }) => {
  await page.setViewportSize(mobile)
  await page.goto('/projects/perd-wai#playground')
  const chart = page.locator('#playground')
  const cups = chart.getByRole('slider', { name: 'Cups sold per day' })
  const planLine = chart.locator('polyline').last()
  const points = await planLine.getAttribute('points')
  await expect(cups).toBeEnabled()
  await expect(chart.locator('[data-balance]')).toHaveText('฿116,100')
  await cups.press('Home')
  await expect(chart.locator('[data-balance]')).toHaveText('−฿270,000')
  await expect(planLine).not.toHaveAttribute('points', points!)
  await chart.getByText('View monthly balances').click()
  await expect(chart.locator('tbody tr:last-child td').nth(1)).toHaveText('−฿270,000')
  await chart.getByRole('slider', { name: 'Price per cup' }).press('End')
  await chart.getByRole('slider', { name: 'Monthly rent' }).press('End')
  await expect(chart.locator('[data-break-even]')).toHaveText('39 cups')
  await chart.getByRole('button', { name: 'Reset inputs' }).click()
  await expect(planLine).toHaveAttribute('points', points!)
  await expect(chart.locator('[data-break-even]')).toHaveText('56 cups')
})

test('the smallest mobile layout fits the full range of café balances', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto('/th/projects/perd-wai#playground')
  const demo = page.locator('#playground')
  const inputs = demo.getByRole('slider')
  await expect(inputs.first()).toBeEnabled()
  await demo.locator('summary').click()
  for (const [cups, price, rent, cash] of [
    ['140', '150', '5000', '฿2,470,800'],
    ['0', '40', '80000', '−฿600,000'],
  ]) {
    await inputs.nth(0).fill(cups)
    await inputs.nth(1).fill(price)
    await inputs.nth(2).fill(rent)
    await expect(demo.locator('[data-balance]')).toHaveText(cash)
    await expect(demo.locator('tbody tr:last-child td').nth(1)).toHaveText(cash)
    const fits = await demo.locator('table').evaluate(table => {
      const viewport = document.documentElement
      const box = table.getBoundingClientRect()
      const scroll = table.parentElement!
      return {
        page: viewport.scrollWidth <= viewport.clientWidth,
        table: box.left >= 0 && box.right <= viewport.clientWidth,
        rows: scroll.scrollWidth <= scroll.clientWidth,
      }
    })
    expect(fits).toEqual({ page: true, table: true, rows: true })
  }
})

test('walking guide changes equipment and jumps to the next section without motion', async ({ page }) => {
  await page.setViewportSize(mobile)
  await page.goto('/')
  const guide = page.locator('.section-guide')
  await expect(guide).not.toBeVisible()
  await page.locator('.intro-links a[href="#projects"]').click()
  await expect(guide).toHaveAttribute('data-tool', 'laptop')
  await guide.click()
  await expect(page).toHaveURL('/#playground')
  await expect(guide).toHaveAttribute('data-tool', 'cup')
  await expect(guide.locator('svg').first()).toHaveCSS('transform', /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => document.getElementById('journal')?.scrollIntoView({ behavior: 'instant' }))
  await expect(guide).toHaveAttribute('data-tool', 'book')
  await expect.poll(() => guide.locator('svg').first().evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m41)).toBeGreaterThan(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(guide.locator('svg').first()).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(guide).toHaveAttribute('data-tool', 'mail')
  await guide.click()
  await expect(page).toHaveURL('/#main-content')
  await expect(guide).not.toBeVisible()
})

test('unknown content has a localized HTTP 404 instead of a soft success', async ({ page }) => {
  for (const path of ['/nothing', '/th/unlisted', '/projects/missing-case', '/th/journal/no-such-entry',
    '/services/missing', '/th/services/missing']) {
    expect((await page.goto(path))?.status()).toBe(404)
    await expect(page.locator('html')).toHaveAttribute('lang', path.startsWith('/th') ? 'th' : 'en')
    await expect(page.locator('main h1')).toContainText(path.startsWith('/th') ? 'ไม่พบ' : 'Specimen')
  }
})

test('a buyer can follow a service answer across languages and request a quote', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.goto('/services')
  const path = '/services/business-websites'
  await page.locator('main a[href="' + path + '"]').first().click()
  await expect(page).toHaveURL(path)
  await page.locator('#question-1 h3 a').click()
  await expect(page).toHaveURL(path + '#question-1')
  await page.locator('a[hreflang=th]').click()
  await expect(page).toHaveURL('/th' + path + '#question-1')
  await expect(page.locator('#question-1 p')).toBeVisible()
  await expect(page.locator('main a[href="/th/projects/layer-3d"]')).toBeVisible()
  await page.getByRole('link', { name: 'ขอประเมินงาน' }).click()
  await expect(page).toHaveURL(/\/th\/contact\?subject=/)
  const subject = new URL(page.url()).searchParams.get('subject')
  expect(subject).toBe('สนใจเว็บไซต์ธุรกิจ')
  const mail = page.locator('main a[href^="mailto:"]').first()
  await expect(mail).toHaveAttribute('href', /\?subject=/)
  expect(decodeURIComponent((await mail.getAttribute('href'))!)).toContain(subject)
})
