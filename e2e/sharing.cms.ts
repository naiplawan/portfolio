import { randomBytes, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import sharp from 'sharp'
import type { Catalog } from '../lib/studio/catalog'
import type { SharingIndex } from '../lib/sharing'
import { studioSandbox } from './studio-sandbox'

const setup = studioSandbox()
const api = '/api/studio'
const images = api + '/images'

async function metadata(page: Page, request: APIRequestContext, path: string, privateId?: string) {
  const response = await request.get(path, { headers: { 'User-Agent': 'Twitterbot/1.0' } })
  expect(response.status(), path).toBe(200)
  const html = await response.text()
  if (privateId) expect(html.includes(privateId)).toBe(false)
  const result = await page.evaluate(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const meta = (name: string) => doc.head.querySelector<HTMLMetaElement>('meta[' +
      (name.startsWith('og:') ? 'property' : 'name') + '="' + name + '"]')?.content
    const post = [...doc.querySelectorAll('script[type="application/ld+json"]')]
      .map(tag => JSON.parse(tag.textContent!)).find(data => data['@type'] === 'BlogPosting')
    return {
      title: doc.title, description: meta('description'), social: meta('og:title'), summary: meta('og:description'),
      alt: meta('og:image:alt'), image: meta('og:image') || '', heading: doc.querySelector('main h1')?.textContent,
      canonical: doc.head.querySelector('link[rel=canonical]')?.getAttribute('href'),
      twitter: ['title', 'description', 'image', 'image:alt'].map(key => meta('twitter:' + key)),
      post: post && { image: post.image, description: post.description, headline: post.headline },
    }
  }, html)
  expect(result.twitter).toEqual([result.social, result.summary, result.image, result.alt])
  expect(result.canonical).toContain(path)
  expect(result.image).toMatch(/^https:\/\//)
  return result
}

async function card(request: APIRequestContext, url: string) {
  const response = await request.get(new URL(url).pathname)
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toMatch(/^image\/png/)
  const png = await response.body()
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
  return png
}

async function accessible(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(v => [v.id, v.nodes[0].target])).toEqual([])
}

test('a Studio owner stages, publishes and resets search and sharing tags without altering page content', async ({ page, request, baseURL }) => {
  test.setTimeout(120_000)
  const headers = { Origin: baseURL!, 'X-Journal-Studio': '1', 'Sec-Fetch-Site': 'same-origin' }
  const errors: string[] = []
  page.on('pageerror', err => errors.push(err.message))
  const action = (data: object) => page.request.post(api, { headers, data })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const field = (name: string) => page.getByLabel(name, { exact: true })
  const row = (path: string) => page.locator('button[data-path="' + path + '"]')
  const thumbnail = page.locator('.st-card-image img')
  const pageAction = { action: 'savePage', path: '/about', revision: null, value: { th: {}, en: {} } }
  const open = async () => {
    await page.goto('/studio')
    await button('SEO และภาพแชร์').click()
    await expect(row('/th/about')).toBeVisible()
  }
  const publish = async () => {
    await button('ตรวจและเผยแพร่').click()
    await expect(page.locator('.st-share-review .st-share-preview')).toHaveCount(2)
    await button('เผยแพร่ข้อมูลหน้าเว็บ').click()
    await expect(page.locator('.st-notice')).toContainText('เผยแพร่ข้อมูลหน้าเว็บแล้ว')
    await expect(row('/th/about')).toBeVisible()
  }

  expect((await action({ action: 'pages' })).status()).toBe(401)
  expect((await action(pageAction)).status()).toBe(401)
  expect((await request.post(images, { headers, data: {} })).status()).toBe(401)
  const login = await action({ action: 'activate', code: setup.code, password: randomBytes(20).toString('hex') })
  expect(login.status()).toBe(200)
  for (const path of ['/studio', '/projects/no-such-project', '/journal/not-a-page']) {
    expect((await action({ ...pageAction, path })).status()).toBe(400)
  }
  const uploadHeaders = { ...headers, 'Content-Type': 'image/png' }
  const bad = Buffer.from('<svg/>')
  expect((await request.post(images, { headers: uploadHeaders, data: bad })).status()).toBe(401)
  expect((await page.request.post(images, { headers: uploadHeaders, data: bad })).status()).toBe(400)
  expect((await page.request.post(images, { headers: { ...uploadHeaders, Origin: 'https://example.org' }, data: bad })).status()).toBe(403)
  const missing = { image: { kind: 'upload', id: randomUUID() } }
  expect((await action({ ...pageAction, value: { th: missing, en: {} } })).status()).toBe(422)

  // An unbroken title can come from the longer social field. Neither it nor
  // an unbroken caption may push the footer down or cover the site name.
  async function footer(headline: string, caption: string) {
    const image = { kind: 'design', art: 'lab', headline, caption }
    const result = await page.request.post(images, { headers, data: { locale: 'en', image } })
    expect(result.status()).toBe(200)
    return sharp(await result.body()).extract({ left: 860, top: 530, width: 340, height: 100 }).raw().toBuffer()
  }
  const expected = await footer('Short heading', 'Short caption')
  expect((await footer('W'.repeat(126), 'W'.repeat(80))).equals(expected)).toBe(true)

  const original = await metadata(page, request, '/th/about')
  const english = await metadata(page, request, '/about')
  await open()
  await accessible(page)
  await field('ค้นหาหน้าเว็บ').fill('/th/about')
  await expect(page.locator('.st-site-row')).toHaveCount(1)
  const publishedScore = row('/th/about').locator('.st-score')
  const editorScore = page.locator('.st-seo-panel .st-score')
  const baseline = await publishedScore.getAttribute('data-score')
  await row('/th/about').click()
  const title = 'ทำเว็บสองภาษา & ระบบจัดการเนื้อหา'
  const description = 'รายละเอียดสำหรับผลค้นหา'
  const profile = async (prefix = '/th') => {
    const response = await request.get(prefix + '/llms.txt')
    expect(response.ok()).toBe(true)
    return response.text()
  }
  const social = 'ตัวอย่างเมื่อแชร์ "เรื่องของเรา"'
  const summary = 'ข้อความสำหรับโซเชียล'
  const alt = 'โมเดลดีเอ็นเอกับหลอดทดลอง'
  await field('ชื่อสำหรับผลค้นหา').fill(title)
  await field('คำอธิบายสำหรับผลค้นหา').fill(description)
  await expect(editorScore).not.toHaveAttribute('data-score', baseline!)
  const draftScore = await editorScore.getAttribute('data-score')
  await page.locator('.st-share-fields summary').click()
  await field('ชื่อเมื่อแชร์').fill(social)
  await field('คำอธิบายเมื่อแชร์').fill(summary)
  await button('ดีเอ็นเอ').click()
  await field('ข้อความบนภาพ').fill('จากชีววิทยาสู่การพัฒนาเว็บ')
  await field('ข้อความท้ายภาพ').fill('React · Next.js')
  await field('คำอธิบายภาพ (Alt text)').fill(alt)
  await expect(thumbnail).toHaveAttribute('src', /^blob:/)
  await expect(page.locator('.st-card-body strong')).toHaveText(social)
  await expect(page.locator('.st-search-result strong')).toHaveText(title)
  await expect(editorScore).toHaveAttribute('data-score', draftScore!)
  await accessible(page)
  await button('English').click()
  await expect(field('ชื่อสำหรับผลค้นหา')).toHaveValue('')
  await button('ภาษาไทย').click()
  await page.keyboard.press('Control+s')
  await expect(page.locator('.st-save')).toContainText('บันทึกร่างแล้ว')
  expect(await metadata(page, request, '/th/about')).toEqual(original)
  expect(await profile()).not.toContain(title)
  expect((await action(pageAction)).status()).toBe(409)

  await open()
  const preview = page.waitForResponse(response => response.url().endsWith(images) && response.request().method() === 'POST')
  await expect(row('/th/about')).toContainText('มีร่าง')
  await expect(publishedScore).toHaveAttribute('data-score', baseline!)
  await row('/th/about').click()
  await expect(field('ชื่อสำหรับผลค้นหา')).toHaveValue(title)
  await expect(thumbnail).toHaveAttribute('src', /^blob:/)
  const rendered = await (await preview).body()
  await publish()
  await expect(publishedScore).toHaveAttribute('data-score', draftScore!)
  const live = await metadata(page, request, '/th/about')
  expect(live).toMatchObject({ title, description, social, summary, alt, heading: original.heading, canonical: original.canonical })
  expect(await profile()).toContain(title)
  expect(await profile()).toContain(description)
  expect(await profile('')).not.toContain(title)
  expect(live.image).toMatch(/\/social-image\/th\/[a-f0-9]{20}\/about$/)
  expect((await card(request, live.image)).equals(rendered)).toBe(true)
  expect(await metadata(page, request, '/about')).toEqual(english)

  await page.setViewportSize({ width: 390, height: 844 })
  await row('/th/about').click()
  await field('เลือกรูปภาพแชร์').setInputFiles('public/assets/lab/terminal.webp')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('slider', { name: /ซูม/ }).fill('140')
  await page.getByRole('slider', { name: /ซ้าย/ }).fill('65')
  await accessible(page)
  await button('เก็บในคลังและใช้รูปนี้').click()
  await expect(thumbnail).toHaveAttribute('src', /\/api\/studio\/images\?id=/)
  const privatePath = (await thumbnail.getAttribute('src'))!
  const id = new URL(privatePath, baseURL).searchParams.get('id')!
  expect((await request.get(privatePath, { headers })).status()).toBe(401)
  expect((await page.request.get(privatePath, { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status()).toBe(403)
  const photo = await page.request.get(privatePath, { headers })
  expect(photo.status()).toBe(200)
  expect(photo.headers()['cache-control']).toContain('no-store')
  const spare = await page.request.post(images, { headers: uploadHeaders, data: await photo.body() })
  expect(spare.status()).toBe(200)
  const duplicate = (await spare.json()).id
  expect(duplicate).not.toBe(id)
  expect((await action({ action: 'removeImage', id: duplicate })).status()).toBe(200)
  expect((await page.request.get(images + '?id=' + duplicate, { headers })).status()).toBe(404)
  await button('บันทึกร่าง').click()
  await expect(page.locator('.st-save')).toContainText('บันทึกร่างแล้ว')
  expect((await action({ action: 'removeImage', id })).status()).toBe(409)
  expect(await metadata(page, request, '/th/about', id)).toEqual(live)
  await publish()
  const uploaded = await metadata(page, request, '/th/about', id)
  expect(uploaded.image).not.toBe(live.image)
  expect((await card(request, uploaded.image)).equals(await photo.body())).toBe(true)
  expect((await request.get(new URL(live.image).pathname)).status()).toBe(404)
  expect((await action({ action: 'removeImage', id })).status()).toBe(409)

  await row('/th/about').click()
  page.once('dialog', dialog => dialog.accept())
  await button('คืนค่าเริ่มต้น').click()
  await expect(editorScore).toHaveAttribute('data-score', baseline!)
  await publish()
  await expect(publishedScore).toHaveAttribute('data-score', baseline!)
  expect(await metadata(page, request, '/th/about')).toEqual(original)
  expect(await profile()).not.toContain(title)
  expect((await request.get(new URL(uploaded.image).pathname)).status()).toBe(404)

  // Reuse the private image in an article. Its draft and article history must keep it alive.
  const catalog = await (await action({ action: 'read' })).json() as Catalog
  const post = catalog.articles.find(doc => doc.entry.status === 'published')!
  const { slug } = post
  const path = '/th/journal/' + slug
  const article = await metadata(page, request, path)
  const other = await metadata(page, request, '/journal/' + slug)
  await button('บทความ').click()
  await row(path).click()
  await expect(button('SEO และภาพแชร์')).toHaveAttribute('aria-pressed', 'true')
  await expect(editorScore).toBeVisible()
  await field('ชื่อสำหรับผลค้นหา').fill(title)
  await field('คำอธิบายสำหรับผลค้นหา').fill(description)
  await button('คลังรูป (1)').click()
  const download = page.waitForEvent('download')
  await button('ดาวน์โหลดรูปที่ 1').click()
  const png = await download
  expect(png.suggestedFilename()).toBe('share-' + id + '.png')
  expect((await readFile(await png.path())).equals(await photo.body())).toBe(true)
  await button('ใช้รูปที่ 1').click()
  await expect(thumbnail).toHaveAttribute('src', privatePath)
  await expect(page.locator('.st-save')).toContainText('บันทึกร่างแล้ว')
  expect(await metadata(page, request, path, id)).toEqual(article)
  expect((await action({ action: 'removeImage', id })).status()).toBe(409)
  await button('ตรวจและเผยแพร่').click()
  await expect(page.locator('.st-review')).toContainText('แก้เฉพาะ SEO และภาพแชร์')
  await expect(page.locator('.st-compare-score .st-score')).toHaveCount(2)
  await button('เขียน').click()
  await field('ชื่อบทความ').fill('เนื้อหาที่เขียนค้างไว้')
  await button('ตรวจและเผยแพร่').click()
  await button('ตรวจเนื้อหาบทความ').click()
  await field('ชื่อบทความ').fill(post.entry.th.title)
  await button('ตรวจและเผยแพร่').click()
  await expect(page.locator('.st-review')).toContainText('แก้เฉพาะ SEO และภาพแชร์')
  await button('อัปเดตบทความ').click()
  await expect(page.locator('.st-notice')).toContainText('เผยแพร่ทั้งสองภาษาแล้ว')
  const changed = await metadata(page, request, path, id)
  expect(await profile()).toContain(title)
  expect(changed).toMatchObject({
    title, social: title, description, summary: description, heading: article.heading, canonical: article.canonical,
    post: { headline: article.post.headline, description, image: changed.image },
  })
  expect((await card(request, changed.image)).equals(await photo.body())).toBe(true)
  expect(await metadata(page, request, '/journal/' + slug)).toEqual(other)

  const revision = async (name: string) => {
    const result = await (await action({ action: 'read' })).json() as Catalog
    return result.articles.find(doc => doc.slug === name)!.revision
  }
  expect((await action({ action: 'hide', slug, revision: await revision(slug) })).status()).toBe(200)
  expect((await request.get(new URL(changed.image).pathname)).status()).toBe(404)
  expect((await action({ action: 'show', slug, revision: await revision(slug) })).status()).toBe(200)
  await card(request, changed.image)
  const restore = { action: 'publish', slug, base: await revision(slug), revision: null, id: randomUUID(), entry: post.entry }
  expect((await action(restore)).status()).toBe(200)
  expect(await metadata(page, request, path)).toEqual(article)
  expect((await request.get(new URL(changed.image).pathname)).status()).toBe(404)
  expect((await action({ action: 'removeImage', id })).status()).toBe(409)

  // Also exercise home and parameterized routes whose head tags were warmed before the change.
  const index = await (await action({ action: 'pages' })).json() as SharingIndex
  for (const route of ['/', index.pages.find(p => p.group === 'projects')!.path, index.pages.find(p => p.group === 'services')!.path]) {
    const before = await metadata(page, request, route)
    const image = { kind: 'design', art: 'terminal', headline: 'Web studio', caption: '' }
    const edit = { action: 'publishPage', path: route, revision: null, value: { en: { title: 'Web studio', image }, th: {} } }
    const result = await action(edit)
    expect(result.status()).toBe(200)
    const after = await metadata(page, request, route)
    expect(after).toMatchObject({ title: 'Web studio', social: 'Web studio', canonical: before.canonical })
    await card(request, after.image)
    expect((await action({ ...edit, revision: (await result.json()).revision, value: pageAction.value })).status()).toBe(200)
    expect(await metadata(page, request, route)).toEqual(before)
  }
  expect(errors).toEqual([])
})
