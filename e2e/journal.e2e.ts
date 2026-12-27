import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Entry } from '../lib/journal/model'
import { publicPaths } from './public-paths'

const articles = publicPaths.filter(path => path.startsWith('/journal/')).map(path => {
  const file = resolve('content' + path + '.json')
  const entry: Entry = JSON.parse(readFileSync(file, 'utf8'))
  return { path, entry, file }
})

test('readers can combine category, tag and search without moving the search controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/journal')
  await page.locator('nav button[aria-label]').waitFor()
  const input = page.getByRole('searchbox', { name: 'Search articles' })
  const post = articles[0]
  const category = { engineering: 'Engineering', business: 'For business', notes: 'Field notes' }[post.entry.category]
  const start = await input.boundingBox()
  await page.getByRole('button', { name: category, exact: true }).click()
  await page.getByLabel('Filter by tag').selectOption({ label: post.entry.tags[0] })
  await input.fill(post.entry.title)
  const result = page.locator('.j-result[href="' + post.path + '"]')
  await expect(result).toBeVisible()
  expect(Math.abs((await input.boundingBox())!.y - start!.y)).toBeLessThan(3)
  const filtered = new URL(page.url()).searchParams
  expect(filtered.get('q')).toBe(post.entry.title)
  expect(filtered.get('tag')).toBe(post.entry.tags[0])
  expect(filtered.get('category')).toBe(post.entry.category)
  await page.reload()
  await expect(input).toHaveValue(post.entry.title)
  await result.click()
  await expect(page.locator('article h1')).toHaveText(post.entry.title)
  await page.locator('.j-tags a').first().click()
  await expect(page.getByLabel('Filter by tag')).toHaveValue(post.entry.tags[0])
  await input.fill('zz-unmatched-search-term')
  await expect(page.locator('.j-empty')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page).toHaveURL('/journal')
  await expect(page.locator('.j-feature, .j-result')).toHaveCount(articles.length)
})

test('an article exposes matching metadata, sections, code and a shareable URL', async ({ page, baseURL, context }) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read'])
  const post = articles.find(({ entry }) => entry.sections.some(s => s.code)) ?? articles[0]
  await page.goto(post.path + '?ref=private')
  const title = page.locator('article h1')
  await expect(title).toHaveText(post.entry.title)
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
  const og = await page.locator('meta[property="og:image"]').first().getAttribute('content')
  expect(new URL(og!).pathname).toBe(post.path.replace('/journal/', '/journal-card/en/'))
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents()
  const data = scripts.map(s => JSON.parse(s)).find(item => item['@type'] === 'BlogPosting')
  expect(data).toMatchObject({ headline: post.entry.title, image: og, inLanguage: 'en', datePublished: post.entry.date })
  await expect(page.locator('#answer')).toContainText(post.entry.answer)
  await page.getByRole('button', { name: 'Copy link' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toEqual(baseURL + post.path)
  await page.locator('.j-desktop-toc a[href="#part-1"]').click()
  await expect(page).toHaveURL(/#part-1$/)
  await expect(page.locator('#part-1 h2')).toHaveText(post.entry.sections[0].heading)
  const example = post.entry.sections.find(s => s.code)
  if (example) {
    await page.getByRole('button', { name: 'Copy code' }).first().click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(example.code)
  }
  await expect(page.locator('.j-related li a')).toHaveCount(Math.min(3, articles.length - 1))
  await expect(page.locator('[data-journal-contact]')).toHaveAttribute('href', '/contact')
})

test('Thai readers can open the mobile contents menu and interact with an example', async ({ page }) => {
  const post = articles.find(({ entry }) => entry.demo === 'budget')
  test.skip(!post, 'No live budget example')
  await page.setViewportSize({ width: 375, height: 810 })
  await page.goto('/th' + post!.path)
  await page.getByRole('button', { name: 'คัดลอกลิงก์' }).waitFor()
  await page.locator('.j-mobile-toc summary').click()
  await page.locator('.j-mobile-toc a[href="#example"]').click()
  await expect(page).toHaveURL(/#example$/)
  const first = page.locator('.j-output strong')
  const initial = await first.innerText()
  await page.getByRole('slider', { name: 'จำนวนวัน' }).press('ArrowRight')
  await expect(first).not.toHaveText(initial)
  await expect(page.locator('[data-journal-contact]')).toHaveAttribute('href', '/th/contact')
})

test('public Studio keeps unfinished work local, restores it, validates it and requires GitHub to publish', async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 820 })
  await page.goto('/studio')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await page.getByRole('button', { name: 'เขียนบทความ' }).click()
  const title = page.getByLabel('ชื่อบทความ', { exact: true })
  await title.fill('ร่างบนอุปกรณ์นี้')
  await page.getByLabel('ชื่อใน URL').fill('draft-sample')
  await page.getByRole('button', { name: 'เพิ่มตอน' }).click()
  await page.getByRole('button', { name: 'English' }).click()
  await title.fill('My private draft')
  await page.getByRole('button', { name: 'ตรวจและส่ง' }).click()
  await expect(page.locator('.st-issues')).toContainText('TH')
  await expect(page.locator('.st-issues')).toContainText('EN')
  await expect(page.locator('a[href*="/new/main"]')).toHaveCount(0)
  await page.reload()
  await page.getByRole('button', { name: /ร่างในเครื่อง \(1\)/ }).click()
  await page.getByRole('button', { name: 'เปิดร่าง' }).click()
  await expect(title).toHaveValue('ร่างบนอุปกรณ์นี้')
  await page.getByRole('button', { name: 'ตัวอย่าง', exact: true }).click()
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('h1')).toHaveText('My private draft')
  await page.getByRole('button', { name: 'กลับคลังบทความ' }).click()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'ลบร่าง' }).click()
  await expect(page.getByRole('button', { name: /ร่างในเครื่อง \(0\)/ })).toBeVisible()
  const post = articles[0]
  await page.locator('input[type="file"]').setInputFiles(post.file)
  await expect(title).toHaveValue(post.entry.th.title)
  await page.getByLabel('เมื่อการเปลี่ยนแปลงนี้ขึ้นเว็บ').selectOption('draft')
  await page.getByRole('button', { name: 'ตรวจและส่ง' }).click()
  await expect(page.locator('.st-review h2')).toHaveText('ตรวจการซ่อนบทความ')
  await expect(page.getByRole('link', { name: /เปิด GitHub/ })).toHaveAttribute('href',
    'https://github.com/naiplawan/portfolio/edit/main/content' + post.path + '.json')
  await expect(page.getByRole('button', { name: 'สร้าง Pull Request' })).toHaveCount(0)
  expect((await request.post('/api/studio', { data: { action: 'sync' } })).status()).toBe(404)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('the Studio library and editor are accessible with the keyboard', async ({ page }) => {
  await page.goto('/studio')
  const add = page.getByRole('button', { name: 'เขียนบทความ' })
  await add.waitFor()
  for (const view of ['library', 'editor']) {
    if (view === 'editor') await add.press('Enter')
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })), view).toEqual([])
  }
})
