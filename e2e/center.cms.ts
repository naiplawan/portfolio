import sharp from 'sharp'
import { createHash, randomBytes } from 'node:crypto'
import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import type { Catalog } from '../lib/studio/catalog'
import type { Site } from '../lib/studio/control'
import { studioSandbox } from './studio-sandbox'

const setup = studioSandbox()

test('manage both languages, private drafts, booking requests and SEO in the owner console', async ({
  page,
  request,
  baseURL,
}) => {
  const headers = { Origin: baseURL!, 'Sec-Fetch-Site': 'same-origin', 'X-Journal-Studio': '1' }
  const action = (data: object) => page.request.post('/api/studio', { headers, data })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  for (const name of ['site', 'inbox', 'metrics', 'snapshot', 'schedule', 'sitePublish']) {
    expect((await request.post('/api/studio', { headers, data: { action: name } })).status()).toBe(401)
  }
  expect((await action({ action: 'activate', code: setup.code, password: randomBytes(24).toString('hex') })).ok()).toBe(
    true,
  )
  const initial: Site = await (await action({ action: 'site' })).json()
  const publicHTML = async (path: string) => (await request.get(path)).text()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const screen = page.locator('.cc')
  const accessible = async () => {
    const issues = (await new AxeBuilder({ page }).analyze()).violations
    expect(issues.map((i) => [i.id, i.nodes[0].target])).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.goto('/studio')
  await expect(page.getByRole('heading', { name: 'ภาพรวมเว็บไซต์' })).toBeVisible()
  await accessible()
  await page.locator('.desk-fix').first().click()
  await expect(page.locator('.st-share-fields :focus')).toHaveCount(1)
  await button('ภาพรวม').click()
  await page.keyboard.press('Control+k')
  const commands = page.getByRole('combobox', { name: 'ค้นหาเมนูและบทความ' })
  await commands.fill('website')
  await commands.press('Enter')
  const lead = page.getByRole('textbox', { name: 'คำแนะนำตัว', exact: true })
  await expect(lead).toHaveValue(initial.th.home.lead)
  await page.locator('[data-preview="home.headline.0.word"]').click()
  await expect(page.locator('[data-field="home.headline.0.word"] textarea')).toBeFocused()
  await button('เทียบ TH / EN').click()
  await expect(lead).toHaveCount(2)
  await button('ภาษาไทย').click()
  await button('มือถือ').click()
  await expect(page.locator('.canvas.is-mobile')).toBeVisible()
  await accessible()
  await page.setViewportSize({ width: 360, height: 800 })
  await button('เมนูทั้งหมด').click()
  await expect(button('ตั้งค่าเว็บไซต์')).toBeInViewport()
  await button('เมนูทั้งหมด').click()
  const copy = 'ทดสอบแก้ไขหน้าเว็บในคลังส่วนตัว'
  await lead.fill(copy)
  await expect(page.locator('[data-preview="home.lead"]')).toHaveText(copy)
  page.once('dialog', (dialog) => dialog.dismiss())
  await button('สื่อ').click()
  await expect(lead).toHaveValue(copy)
  await button('บันทึกร่างเว็บไซต์').click()
  await expect(screen).toContainText('บันทึกร่างเว็บไซต์แล้ว')
  expect(await publicHTML('/th')).not.toContain(copy)
  await page.reload()
  await button('จัดการเว็บไซต์').click()
  await expect(lead).toHaveValue(copy)
  await button('ตั้งค่าเว็บไซต์').click()
  await button('การเก็บสถิติ').click()
  await page.getByLabel(/เก็บจำนวนเปิดหน้าเว็บ/).check()
  await button('ราคาและเวลานัด').click()
  await page.getByLabel('เปิดแบบฟอร์มรับงานในหน้านัดหมาย').check()
  await button('+ เพิ่มราคาประเมิน').click()
  const prices = page.locator('.cc-array').filter({ hasText: 'ราคาประเมิน' })
  await prices.locator('summary').first().click()
  await prices.getByLabel('ภาษาไทย').fill('เว็บไซต์เบื้องต้น')
  await prices.getByLabel('English').fill('Starter site')
  await prices.getByLabel('ราคา (บาท)').fill('15000')
  await accessible()
  await button('ตรวจการเปลี่ยนแปลง').click()
  await button('ยืนยันเผยแพร่ทั้งเว็บไซต์').click()
  await expect(screen).toContainText('เผยแพร่ข้อมูลเว็บไซต์แล้ว')
  await expect.poll(() => publicHTML('/th'), { timeout: 15000 }).toContain(copy)
  expect(await publicHTML('/')).not.toContain(copy)
  await button('วิเคราะห์ SEO').click()
  await button('บันทึกคะแนนวันนี้').click()
  await expect(screen).toContainText('บันทึกคะแนนทุกหน้าทั้งสองภาษาแล้ว')
  await expect(screen.locator('.cc-bars span')).toHaveCount(1)
  await accessible()
  const customer = await page
    .context()
    .browser()!
    .newPage({ baseURL, viewport: { width: 390, height: 810 } })
  const hit = customer.waitForResponse((r) => r.url().endsWith('/api/visit'), { timeout: 10000 })
  await customer.goto('/booking')
  expect((await hit).status()).toBe(204)
  await expect.poll(async () => await (await action({ action: 'traffic' })).text()).toContain('/booking')
  await customer.getByLabel('Starter site').check()
  await expect(customer.locator('#request output')).toContainText('15,000')
  await customer.locator('#request [name=name]').fill('Studio Customer')
  await customer.locator('#request [name=email]').fill('sample@example.org')
  await customer.locator('#request [name=message]').fill('Private request detail')
  await customer.locator('#request [name=consent]').check()
  await customer.locator('#request button').click()
  await expect(customer.locator('#request')).toContainText('Request received')
  await customer.close()
  await button('สถิติ').click()
  await expect(screen).toContainText('จำนวนเปิดหน้า')
  await button('ลูกค้า').click()
  await screen.getByText(/มาใหม่ · Studio Customer/).click()
  await screen.getByLabel('สถานะลูกค้า').selectOption('won')
  await screen.getByLabel('บันทึกส่วนตัว').fill('Internal record')
  await button('บันทึกลูกค้า').click()
  await expect(screen).toContainText('รับงาน · Studio Customer')
  expect(await publicHTML('/booking')).not.toContain('sample@example.org')
  expect(await (await action({ action: 'read' })).text()).not.toContain('Internal record')
  const png = await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#234566' } })
    .png()
    .toBuffer()
  const upload = await page.request.post('/api/studio/images', {
    headers: { ...headers, 'Content-Type': 'image/png' },
    data: png,
  })
  expect(upload.ok()).toBe(true)
  const { id } = await upload.json()
  const photo = '/media/' + createHash('sha256').update(id).digest('hex').slice(0, 24)
  const status = async () => (await request.get(photo)).status()
  expect(await status()).toBe(404)
  const catalog: Catalog = await (await action({ action: 'read' })).json()
  const changed = structuredClone(initial)
  changed.projects[0].photo = id
  changed.contact.email = 'hello@example.org'
  changed.th.faq[0].answer = 'คำตอบสำหรับทดสอบการเผยแพร่'
  changed.projects[0].description = 'Testing public project description'
  changed.en.services.offers[0].summary = 'Testing public service summary'
  const publish = await action({ action: 'sitePublish', revision: catalog.site!.revision, site: changed })
  expect(publish.ok()).toBe(true)
  await expect.poll(status).toBe(200)
  expect((await request.head(photo)).status()).toBe(200)
  await expect.poll(() => publicHTML('/th')).toContain(photo)
  expect(await publicHTML('/projects')).not.toContain(id)
  for (const [path, value] of [
    ['/contact', changed.contact.email],
    ['/th/contact', changed.contact.email],
    ['/th', changed.th.faq[0].answer],
    ['/th/llms.txt', changed.th.faq[0].answer],
    ['/projects/' + changed.projects[0].slug, changed.projects[0].description],
    ['/services/' + changed.en.services.offers[0].slug, changed.en.services.offers[0].summary],
  ]) {
    await expect.poll(() => publicHTML(path), { timeout: 15000 }).toContain(value)
  }
  const reset = await action({ action: 'sitePublish', revision: (await publish.json()).site.revision, site: initial })
  expect(reset.ok()).toBe(true)
  await expect.poll(status).toBe(404)
  for (const path of ['/th', '/', '/projects', '/projects/' + changed.projects[0].slug, '/contact', '/th/contact']) {
    await expect.poll(() => publicHTML(path)).not.toContain(photo)
    expect(await publicHTML(path)).not.toContain(changed.contact.email)
  }
  await button('คลังบทความ').click()
  await button('โหลดข้อมูลล่าสุด').click()
  await expect(page.locator('.st-notice')).toContainText('โหลดข้อมูลล่าสุดแล้ว')
  await button('สื่อ').click()
  await expect(page.getByRole('link', { name: 'ดูรูปที่ 1' })).toBeVisible()
  await button('ภาพรวม').click()
  await button('เขียนบทความ').click()
  await button('เทียบ TH / EN').click()
  const titles = page.getByRole('textbox', { name: 'ชื่อบทความ', exact: true })
  await expect(titles).toHaveCount(2)
  await titles.first().fill('บทความตัวอย่าง')
  await titles.last().fill('Live preview')
  await button('English').click()
  await button('พรีวิวขณะเขียน').click()
  await expect(page.locator('.desk-reading h1')).toHaveText('Live preview')
  await button('ภาษาไทย').click()
  await expect(page.locator('.desk-reading h1')).toHaveText('บทความตัวอย่าง')
  await accessible()
  await expect(page.locator('.st-save')).toContainText('บันทึกร่างแล้ว', { timeout: 10000 })
  expect(errors).toEqual([])
})
