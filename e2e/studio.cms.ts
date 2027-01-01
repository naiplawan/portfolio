import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { studioSandbox } from './studio-sandbox'

const setup = studioSandbox()
const password = randomBytes(24).toString('hex')
const slug = 'studio-test-' + randomBytes(4).toString('hex')
const title = 'บทความทดสอบการเผยแพร่บนเว็บ ' + slug.slice(-8)
const englishTitle = 'Direct publishing test'
const routes = ['/journal', '/th/journal', '/journal/feed.xml', '/th/journal/feed.xml', '/sitemap.xml', '/llms.txt', '/th/llms.txt']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function signIn(page: Page) {
  await page.goto('/studio')
  await page.locator('input[name=password]').fill(password)
  await button(page, 'เข้าสู่ระบบ').click()
  await expect(button(page, 'เขียนบทความ')).toBeVisible()
}

async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) }))).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

// next start can read the whole checkout. Vercel regenerates cards using only traced files.
test('deployed card and preview renderers include the relevant fonts and illustrations', () => {
  const fonts = ['lab.png', 'fonts/noto-sans-thai-latin-700-normal.woff', 'fonts/noto-sans-thai-thai-700-normal.woff']
    .map(asset => resolve('app/opengraph-image', asset))
  const illustrations = ['dna.webp', 'terminal.webp'].map(asset => resolve('public/assets/lab', asset))
  for (const route of ['journal-card/[locale]/[slug]', 'api/studio/images', 'social-image/[locale]/[version]/[...target]']) {
    const trace = resolve('.next/server/app', route, 'route.js.nft.json')
    const { files }: { files: string[] } = JSON.parse(readFileSync(trace, 'utf8'))
    const bundled = new Set(files.map(file => resolve(dirname(trace), file)))
    for (const asset of route.startsWith('journal-card/') ? fonts : [...fonts, ...illustrations]) {
      expect(bundled.has(asset), route + ' needs ' + asset).toBe(true)
    }
  }
})

test('the Studio cover can render before session validation without granting access', async ({ page, request, baseURL }) => {
  const anonymous = await request.get('/studio')
  expect(anonymous.headers()['cache-control']).toContain('no-store')
  expect(await anonymous.text()).toContain('class="st-cover"')
  await page.context().addCookies([{ name: 'journal-sandbox', value: 'expired', url: baseURL!, httpOnly: true }])
  const response = await page.goto('/studio')
  expect(await response!.text()).not.toContain('class="st-cover"')
  await expect(button(page, 'เข้าสู่ระบบ')).toBeVisible()
  await expect(page.locator('.st-cover')).toBeVisible()
  await expect(button(page, 'เขียนบทความ')).toHaveCount(0)
})

test('an owner activates once, saves across devices, publishes, versions, hides and restores without a build', async ({ page, browser, request, baseURL }) => {
  const api = '/api/studio'
  const headers = { Origin: baseURL!, 'X-Journal-Studio': '1', 'Sec-Fetch-Site': 'same-origin' }
  const data = { action: 'read' }
  expect((await request.post(api, { headers, data })).status()).toBe(401)
  expect((await request.post(api, { headers: { ...headers, Origin: 'https://example.org' }, data })).status()).toBe(403)
  const failed: string[] = []
  page.on('pageerror', error => failed.push(error.message))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/studio')
  await expect(button(page, 'เข้าสู่ระบบ')).toBeVisible()
  await accessible(page)
  await page.goto('about:blank')
  await page.goto('/studio#activate=' + setup.code)
  await page.locator('input[name=password]').fill(password)
  await page.locator('input[name=confirm]').fill(password)
  expect(new URL(page.url()).hash).toBe('')
  await button(page, 'บันทึกรหัสผ่าน').click()
  await expect(button(page, 'เขียนบทความ')).toBeVisible()
  const cookie = (await page.context().cookies()).find(c => c.name === 'journal-sandbox')
  expect(cookie?.httpOnly).toBe(true)
  expect(cookie?.sameSite).toBe('Strict')
  expect((await request.post(api, { headers, data: { action: 'activate', code: setup.code, password } })).status()).toBe(401)
  await accessible(page)

  // Ownership values belong to this disposable catalog only. Never submit them to external services.
  await button(page, 'คลังบทความ').click()
  await button(page, 'ดูสถิติและการค้นหา').click()
  await page.locator('.st-setup summary').first().click()
  const proofForm = page.locator('.st-proofs')
  const google = 'public-test-owner-00000000000000000000001'
  const bing = 'abcdef0123456789abcdef0123456789'
  const fake = { action: 'verifySite', current: 'incorrect', google, bing, revision: null }
  expect((await request.post(api, { headers, data: fake })).status()).toBe(401)
  expect((await page.request.post(api, { headers, data: fake })).status()).toBe(401)
  expect((await page.request.post(api, { headers, data: { ...fake, google: '<script>' } })).status()).toBe(400)
  await proofForm.locator('[name=google]').fill('<meta name="google-site-verification" content="' + google + '" />')
  await proofForm.locator('[name=bing]').fill(bing)
  await accessible(page)
  await proofForm.locator('[name=current]').fill(password)
  page.once('dialog', d => d.accept())
  await button(page, 'บันทึกแท็กยืนยันเว็บไซต์').click()
  await expect(page.locator('.st-setup [role=status]')).toContainText('บันทึกการตั้งค่าหน้าแรกแล้ว')
  await expect(proofForm.locator('[name=current]')).toHaveValue('')
  for (const home of ['/', '/th']) {
    const html = await (await request.get(home)).text()
    expect(html).toContain('name="google-site-verification" content="' + google + '"')
    expect(html).toContain('name="msvalidate.01" content="' + bing + '"')
    expect(html.includes(password)).toBe(false)
  }
  await button(page, 'ซ่อนสถิติ').click()

  const previewUrls = new Map<string, string>()
  async function verifyPublic(visible: boolean, text = title) {
    for (const path of routes) {
      const response = await request.get(path)
      expect(response.status(), path).toBe(200)
      const body = await response.text()
      expect(body.includes('/journal/' + slug), path).toBe(visible)
      expect(body.includes('UNPUBLISHED DRAFT'), path).toBe(false)
      if (!visible) expect(body.includes(text), path).toBe(false)
    }
    for (const prefix of ['', '/th']) {
      const service = prefix + '/services/' + (text === title ? 'business-websites' : 'business-systems')
      for (const name of ['business-websites', 'business-systems']) {
        const listing = prefix + '/services/' + name
        const content = await request.get(listing)
        expect(content.status()).toBe(200)
        expect((await content.text()).includes('/journal/' + slug), listing).toBe(visible && service === listing)
      }
      const path = prefix + '/journal/' + slug
      const imagePath = '/journal-card/' + (prefix ? 'th' : 'en') + '/' + slug
      const response = await request.get(path)
      expect(response.status(), path).toBe(visible ? 200 : 404)
      if (visible) {
        const body = await response.text()
        expect(body).toContain(prefix ? text : englishTitle)
        expect(body).toContain('href="' + service + '"')
        const preview = new URL(body.match(/<meta property="og:image" content="([^"]+)"/)?.[1] || '')
        expect(preview.pathname).toBe(imagePath)
        expect(preview.search).toMatch(/^\?v=[a-f0-9]{12}$/)
        previewUrls.set(prefix, preview.pathname + preview.search)
        const home = await request.get(prefix || '/')
        expect(await home.text()).toContain(path)
      }
      // A hidden article must no longer serve its previously advertised URL.
      const image = await request.get(previewUrls.get(prefix) ?? imagePath)
      expect(image.status(), 'social image for ' + path).toBe(visible ? 200 : 404)
      if (visible) expect(image.headers()['content-type']).toMatch(/^image\/png/)
    }
  }

  await button(page, 'เขียนบทความ').press('Enter')
  await page.getByLabel('ชื่อบทความ', { exact: true }).fill('UNPUBLISHED DRAFT')
  await page.getByLabel('ชื่อใน URL').fill('first-draft')
  await accessible(page)
  await button(page, 'ตรวจและเผยแพร่').click()
  await expect(page.locator('.st-issues')).toContainText('TH')
  await expect(page.locator('.st-issues')).toContainText('EN')
  await button(page, 'บันทึกร่าง').click()
  await expect(page.locator('.st-save')).toHaveText(/บันทึกร่างแล้ว/)
  await button(page, 'กลับคลังบทความ').click()
  await expect(page.locator('.st-rows h2')).toHaveText('UNPUBLISHED DRAFT')
  // Import a seed as a new direct publication. Warm both missing and existing cached routes first.
  const sample = JSON.parse(readFileSync('content/journal/website-budget.json', 'utf8'))
  Object.assign(sample, { date: '2099-01-01', updated: null, title: englishTitle })
  sample.th.title = title
  await page.locator('input[type=file]').setInputFiles({
    name: slug + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(sample)),
  })
  await page.getByRole('checkbox', { name: 'เว็บไซต์ธุรกิจ' }).check()
  await expect(page.locator('.st-save')).toHaveText(/บันทึกร่างแล้ว/, { timeout: 9000 })
  await verifyPublic(false)
  const device = await browser.newContext({ baseURL, reducedMotion: 'reduce', viewport: { width: 390, height: 844 } })
  const second = await device.newPage()
  await signIn(second)
  await button(second, 'คลังบทความ').click()
  await button(second, 'ร่าง (2)').click()
  const entry = (p: Page) => p.locator('.st-rows li').filter({ hasText: slug })
  await entry(second).getByRole('button', { name: 'เปิดร่าง' }).click()
  await expect(second.getByRole('checkbox', { name: 'เว็บไซต์ธุรกิจ' })).toBeChecked()
  await button(second, 'ตัวอย่าง').click()
  await expect(second.locator('.j-article h1')).toHaveText(title)
  await button(second, 'English').click()
  await expect(second.locator('.j-article h1')).toHaveText(englishTitle)
  await button(second, 'ตรวจและเผยแพร่').click()
  await expect(second.locator('.st-tips')).toContainText('คำโปรยซ้ำกับ website-budget')
  await expect(second.locator('.st-review')).toContainText('บริการที่เกี่ยวข้อง · เว็บไซต์ธุรกิจ')
  await accessible(second)
  await button(second, 'เผยแพร่ทั้งสองภาษา').click()
  await expect(second.locator('.st-notice')).toContainText('เผยแพร่ทั้งสองภาษาแล้ว')
  await verifyPublic(true)
  const initialUrls = new Map(previewUrls)
  // The old window still has the draft, but must not overwrite the publication.
  await page.getByLabel('ชื่อบทความ', { exact: true }).fill('Stale tab')
  await button(page, 'บันทึกร่าง').click()
  await expect(page.locator('.st-error[role=alert]')).toContainText('มีฉบับใหม่กว่า')
  page.once('dialog', d => d.accept())
  await button(page, 'กลับคลังโดยไม่บันทึก').click()
  await button(page, 'โหลดข้อมูลล่าสุด').click()
  await expect(page.locator('.st-notice')).toContainText('โหลดข้อมูลล่าสุดแล้ว')

  await entry(second).getByRole('button', { name: 'แก้ไข' }).click()
  const revised = title + ' รุ่นแก้ไข'
  await second.getByLabel('ชื่อบทความ', { exact: true }).fill(revised)
  await second.getByRole('checkbox', { name: 'เว็บไซต์ธุรกิจ' }).uncheck()
  await second.getByRole('checkbox', { name: 'ระบบจัดการธุรกิจ' }).check()
  await button(second, 'ตรวจและเผยแพร่').click()
  await button(second, 'อัปเดตบทความ').click()
  await expect(entry(second).locator('h2')).toHaveText(revised)
  await verifyPublic(true, revised)
  expect(previewUrls.get('/th')).not.toBe(initialUrls.get('/th'))
  expect(previewUrls.get('')).toBe(initialUrls.get(''))
  await entry(second).getByRole('button', { name: 'ประวัติ' }).click()
  await expect(second.locator('.st-history')).toContainText(title)

  async function confirmAction(name: string) {
    second.once('dialog', d => d.accept())
    const result = second.waitForResponse(r => r.url().endsWith(api) && r.request().method() === 'POST')
    await entry(second).getByRole('button', { name, exact: true }).click()
    expect((await result).status()).toBe(200)
    await expect(button(second, 'โหลดข้อมูลล่าสุด')).toBeEnabled()
  }
  await confirmAction('ซ่อน')
  await verifyPublic(false, revised)
  await button(second, 'ซ่อน (1)').click()
  await confirmAction('ย้ายไปถังขยะ')
  await button(second, 'ถังขยะ (1)').click()
  await confirmAction('กู้คืน')
  await expect(entry(second).locator('h2')).toHaveText(revised)
  await verifyPublic(false, revised)
  await confirmAction('เผยแพร่')
  await verifyPublic(true, revised)
  await confirmAction('ย้ายไปถังขยะ')
  await button(second, 'ถังขยะ (1)').click()
  await confirmAction('ลบถาวร')
  await verifyPublic(false, revised)
  await button(second, 'ร่าง (1)').click()
  second.once('dialog', d => d.accept())
  await button(second, 'ลบร่าง').click()
  await expect(button(second, 'ร่าง (0)')).toBeVisible()

  await button(second, 'ดูสถิติและการค้นหา').click()
  await second.locator('.st-setup summary').first().click()
  await expect(second.locator('.st-proofs [name=google]')).toHaveValue(google)
  for (const name of ['google', 'bing']) await second.locator('.st-proofs [name=' + name + ']').clear()
  await second.locator('.st-proofs [name=current]').fill(password)
  second.once('dialog', d => d.accept())
  await button(second, 'บันทึกแท็กยืนยันเว็บไซต์').click()
  await expect(second.locator('.st-setup [role=status]')).toBeVisible()
  const clean = await (await request.get('/')).text()
  expect(clean.includes(google) || clean.includes(bing)).toBe(false)
  await button(second, 'ซ่อนสถิติ').click()

  await button(second, 'เปลี่ยนรหัสผ่าน').click()
  const updated = randomBytes(23).toString('hex')
  await second.locator('input[name=current]').fill(password)
  await second.locator('input[name=password]').fill(updated)
  await second.locator('input[name=confirm]').fill(updated)
  await button(second, 'บันทึกรหัสผ่าน').click()
  await expect(second.locator('.st-notice')).toContainText('เปลี่ยนรหัสผ่านแล้ว')
  await expect.poll(async () => (await page.request.post(api, { headers, data })).status()).toBe(401)
  await button(second, 'ออกจากระบบ').click()
  await expect(button(second, 'เข้าสู่ระบบ')).toBeVisible()
  expect((await second.request.post(api, { headers, data })).status()).toBe(401)
  await device.close()
  expect(failed).toEqual([])
})
