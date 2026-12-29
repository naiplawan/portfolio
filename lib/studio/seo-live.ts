import { SITE_URL } from '@/lib/constants'
import { localPath, type Locale } from '@/lib/i18n'
import { articleSlug } from '@/lib/journal/options'
import { pagePathSchema } from '@/lib/sharing'
import type { SeoPage } from './seo-score'

type Result = { label: string; ok: boolean; hint: string }
export type LiveAudit = { checks: Result[]; time: number }

const absolute = (path: string) => new URL(path, SITE_URL).href
const sameText = (a: string | null | undefined, b: string) => !!a && a.trim() === b.trim()

function structured(doc: Document, article: boolean) {
  try {
    const types = [...doc.querySelectorAll('script[type="application/ld+json"]')].flatMap(script => {
      const data = JSON.parse(script.textContent || '')
      const items = Array.isArray(data) ? data : data['@graph'] ?? [data]
      return items.flatMap((item: Record<string, unknown>) => item['@type'])
    })
    return types.includes('WebSite') && types.includes('Person') && (!article || types.includes('BlogPosting'))
  } catch { return false }
}

// Inspect the original response without running the public page or writing its markup to Studio.
export function checkHtml(html: string, robots: string, row: SeoPage, locale: Locale, image: string): Result[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const head = doc.head
  const path = localPath(locale, row.path)
  const current = row[locale]
  const one = (selector: string, attr: string) => {
    const results = head.querySelectorAll(selector)
    return results.length === 1 ? results[0].getAttribute(attr) : null
  }
  const urlMatches = (selector: string, expected: string, attr = 'href') => {
    const url = one(selector, attr)
    if (!url) return false
    try { return new URL(url).href === absolute(expected) } catch { return false }
  }
  const meta = (name: string) => one('meta[name="' + name + '"]', 'content')
  const og = (name: string) => one('meta[property="og:' + name + '"]', 'content')
  const directives = [robots, ...[...head.querySelectorAll<HTMLMetaElement>('meta[name]')]
    .filter(node => /^(robots|googlebot)$/i.test(node.name.trim())).map(node => node.content)].join(', ')
  const h1 = doc.querySelectorAll('main h1')
  const alternates = { en: row.path, th: localPath('th', row.path), 'x-default': row.path }
  return [
    { label: 'คำสั่งสำหรับบอต', ok: !/\b(?:noindex|none)\b/i.test(directives),
      hint: 'พบ noindex หรือ none ในหน้าเว็บหรือ X-Robots-Tag ให้ตรวจการตั้งค่าการทำดัชนี' },
    { label: 'ชื่อใน HTML', ok: head.querySelectorAll('title').length === 1 && sameText(doc.title, current.title),
      hint: 'ตรวจแท็ก title ให้มีหนึ่งรายการและตรงกับชื่อที่เผยแพร่' },
    { label: 'คำอธิบายใน HTML', ok: sameText(meta('description'), current.description),
      hint: 'ตรวจ meta description ให้มีหนึ่งรายการและตรงกับคำอธิบายที่เผยแพร่' },
    { label: 'หัวข้อหลัก H1', ok: h1.length === 1 && !!h1[0].textContent?.trim(),
      hint: 'ตรวจให้มีหัวข้อหลัก H1 ที่มีข้อความหนึ่งรายการในเนื้อหาหลัก' },
    { label: 'Canonical', ok: urlMatches('link[rel="canonical"]', path),
      hint: 'ตรวจว่า canonical เป็น URL เต็มของหน้าภาษานี้' },
    { label: 'ภาษาและ hreflang', ok: doc.documentElement.lang === locale &&
      Object.entries(alternates).every(([lang, value]) => urlMatches('link[rel="alternate"][hreflang="' + lang + '"]', value)),
      hint: 'ตรวจภาษาในแท็ก html และลิงก์ en, th และ x-default ให้ตรงกับหน้านี้' },
    { label: 'ข้อมูล JSON-LD', ok: structured(doc, row.group === 'journal'),
      hint: 'ตรวจรูปแบบ JSON-LD และข้อมูล WebSite, Person รวมถึง BlogPosting สำหรับบทความ' },
    { label: 'Open Graph และ X', ok: !!image && sameText(og('title'), current.socialTitle) &&
      sameText(og('description'), current.socialDescription) && urlMatches('meta[property="og:url"]', path, 'content') &&
      urlMatches('meta[property="og:image"]', image, 'content') && !!og('image:alt')?.trim() &&
      meta('twitter:card') === 'summary_large_image' && meta('twitter:title') === og('title') &&
      meta('twitter:description') === og('description') && meta('twitter:image') === og('image') &&
      meta('twitter:image:alt') === og('image:alt'),
      hint: 'ตรวจชื่อ คำอธิบาย ลิงก์ภาพ และ Alt text ของ Open Graph และ X ให้ตรงกับฉบับเผยแพร่' },
  ]
}

const publicCard = /^\/(?:opengraph-image|share-card|journal-card|social-image)(?:\/[a-z0-9-]+)*(?:\?v=[a-f0-9]+)?$/

async function checkCard(path: string, options: RequestInit) {
  if (!publicCard.test(path)) return false
  const res = await fetch(path, options)
  if (res.status !== 200 || !res.headers.get('content-type')?.startsWith('image/png')) return false
  const bytes = new DataView(await (await res.blob()).slice(0, 24).arrayBuffer())
  return bytes.byteLength === 24 && bytes.getUint32(0) === 0x89504e47 && bytes.getUint32(4) === 0x0d0a1a0a &&
    bytes.getUint32(8) === 13 && bytes.getUint32(12) === 0x49484452 &&
    bytes.getUint32(16) === 1200 && bytes.getUint32(20) === 630
}

// Only request paths from the published directory. Never send a draft, a session
// cookie or a URL found in the inspected HTML, and never follow a redirect off site.
export async function auditPublished(row: SeoPage, locale: Locale, image: string, signal: AbortSignal): Promise<LiveAudit> {
  if (!pagePathSchema.safeParse(row.path).success &&
    !(row.path.startsWith('/journal/') && articleSlug.test(row.path.slice('/journal/'.length)))) {
    throw new Error('ไม่พบ URL ในรายการหน้าเผยแพร่')
  }
  const options: RequestInit = {
    signal, method: 'GET', credentials: 'omit', mode: 'same-origin', redirect: 'manual',
    cache: 'no-store', referrerPolicy: 'no-referrer',
  }
  const response = await fetch(localPath(locale, row.path), options)
  if (response.type === 'opaqueredirect') throw new Error('URL นี้เปลี่ยนเส้นทาง กรุณาตรวจลิงก์ของหน้าที่เผยแพร่')
  if (response.status !== 200) throw new Error('เปิดหน้าที่เผยแพร่ไม่ได้ (HTTP ' + response.status + ')')
  if (!response.headers.get('content-type')?.includes('text/html')) throw new Error('URL นี้ไม่ได้ส่งหน้า HTML กลับมา')
  const checks = checkHtml(await response.text(), response.headers.get('x-robots-tag') || '', row, locale, image)

  const readable = await checkCard(image, options).catch(error => {
    if (signal.aborted) throw error
    return false
  })
  checks.push({ label: 'ภาพแชร์ PNG 1200 × 630', ok: readable, hint: 'ตรวจการโหลดไฟล์ภาพ รูปแบบ และขนาดของภาพที่เผยแพร่' })
  return { time: Date.now(), checks }
}
