import { PROFESSIONAL_INFO } from '@/lib/constants'
import { localPath, type Locale } from '@/lib/i18n'
import { articleCopy, displayCopy, hasSharing, type SearchCopy, type SitePage } from '@/lib/sharing'
import type { Catalog } from './catalog'

export type SeoField = keyof SearchCopy
type Check = {
  field: SeoField
  label: string
  points: number
  max: number
  detail: string
}
export type SeoReport = { score: number; checks: Check[]; issues: Check[]; hints: Record<SeoField, string> }
type Locations = Record<SeoField, Map<string, string[]>>

// These are editorial targets, not search engine limits. Count visible characters,
// so a Thai vowel or tone mark on a consonant isn't counted as another letter.
export const targets = { title: [20, 60], description: [80, 160] } as const
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null
const fields = ['title', 'description'] as const
const labels = { title: 'ชื่อ', description: 'คำอธิบาย' }
const visible = (text: string) => text.normalize('NFC').replace(/[\u200b\u2060\ufeff]/g, '').trim().replace(/\s+/g, ' ')
const normalizedSearchText = (text: string) => visible(text).toLowerCase()
const boilerplate = new Set(['home', 'page', 'untitled', 'article title', 'title', 'description', 'หน้าแรก',
  'ไม่มีชื่อ', 'ชื่อบทความ', 'ชื่อหน้า', 'คำอธิบาย', normalizedSearchText(PROFESSIONAL_INFO.name)])
const suffix = ' | ' + normalizedSearchText(PROFESSIONAL_INFO.name)

function locations(): Locations {
  return { title: new Map(), description: new Map() }
}

function evaluate(locale: Locale, text: SearchCopy, peers: Locations, exclude?: string): SeoReport {
  const checks: Check[] = []
  const hints = { title: '', description: '' }
  const fullTitle = normalizedSearchText(text.title)
  const title = fullTitle.endsWith(suffix) ? fullTitle.slice(0, -suffix.length) : fullTitle
  for (const field of fields) {
    const name = labels[field]
    const value = visible(text[field])
    const key = normalizedSearchText(value)
    const add = (label: string, points: number, max: number, detail: string) =>
      checks.push({ field, label, points, max, detail })

    if (!/[\p{L}\p{N}]/u.test(value)) {
      const detail = 'เพิ่ม' + name + 'ที่บอกว่าหน้านี้เกี่ยวกับอะไร'
      add(name + 'สำหรับผลค้นหา', 0, 50, detail)
      hints[field] = 'SEO 0/50 · ' + detail
      continue
    }

    const generic = boilerplate.has(field === 'title' ? title : key)
    const repeated = field === 'description' && (key === title || key === fullTitle)
    const distinct = !generic && !repeated
    add(field === 'title' ? 'ชื่อระบุเรื่องของหน้า' : 'คำอธิบายขยายความจากชื่อ', distinct ? 20 : 0, 20,
      generic ? 'เปลี่ยนข้อความทั่วไปให้ระบุเนื้อหาของหน้านี้' :
      repeated ? 'ขยายความจากชื่อหน้า แทนการใช้ข้อความเดียวกัน' :
        field === 'title' ? 'มีชื่อเรื่องที่ต่างจากข้อความเริ่มต้นทั่วไป' : 'มีข้อความสรุปที่ต่างจากชื่อหน้า')

    const match = peers[field].get(key)?.find(path => path !== exclude)
    add(name + 'ไม่ซ้ำหน้าอื่น', match ? 0 : 15, 15, match
      ? 'ซ้ำกับ ' + localPath(locale, match) + ' ลองเน้นจุดต่างของหน้านี้'
      : 'ไม่พบข้อความซ้ำในหน้าเผยแพร่ภาษาเดียวกัน')

    const count = segmenter ? Array.from(segmenter.segment(value)).length : Array.from(value).length
    const [min, max] = targets[field]
    const fits = count >= min && count <= max
    const near = count >= min / 2 && count <= max * 1.25
    const hint = fits ? 'อยู่ในช่วงแนะนำ' : count < min ? 'ลองเพิ่มรายละเอียด' : 'ลองย่อให้กระชับ'
    add('ความยาว' + name, fits ? 10 : near ? 5 : 0, 10,
      count + ' ตัวอักษร · ' + hint + ' (' + min + '–' + max + ')')

    const script = locale === 'th' ? 'ไทย' : 'ละติน'
    const subject = field === 'title' ? title : value
    const present = locale === 'th' ? /[ก-ฮ]/u.test(subject) : /\p{Script=Latin}/u.test(subject)
    add('ภาษาของ' + name, present ? 5 : 0, 5, present ? 'พบอักษร' + script :
      'ตรวจว่าตั้งใจใช้ข้อความที่ไม่มีอักษร' + script + ' ในหน้านี้')

    const items = checks.filter(check => check.field === field)
    const points = items.reduce((sum, item) => sum + item.points, 0)
    const issue = items.find(item => item.points < item.max)
    hints[field] = 'SEO ' + points + '/50 · ' + (issue?.detail ??
      'แสดง ' + count + ' ตัวอักษร (แนะนำ ' + min + '–' + max + ')')
  }
  return { checks, hints, score: checks.reduce((total, check) => total + check.points, 0),
    issues: checks.filter(check => check.points < check.max) }
}

// Build the comparison set once for the entire published site. Filtering the UI,
// editing a draft or changing an OG caption must never affect another page's score.
export function seoDirectory(pages: SitePage[], records: Catalog['pages'], articles: Catalog['articles']) {
  const source = [
    ...pages.map(page => {
      const record = records?.find(item => item.path === page.path)
      const settings = record?.published
      return {
        path: page.path, group: page.group, page, record,
        th: displayCopy(page.th, settings?.th), en: displayCopy(page.en, settings?.en),
        custom: { th: hasSharing(settings?.th), en: hasSharing(settings?.en) },
      }
    }),
    ...articles.filter(doc => !doc.trashed && doc.entry.status === 'published').map(doc => ({
      path: '/journal/' + doc.slug, group: 'journal' as const, doc,
      th: displayCopy(articleCopy(doc.entry.th), doc.entry.th.sharing),
      en: displayCopy(articleCopy(doc.entry), doc.entry.sharing),
      custom: { th: hasSharing(doc.entry.th.sharing), en: hasSharing(doc.entry.sharing) },
    })),
  ]
  const peers = { th: locations(), en: locations() }
  for (const item of source) {
    for (const locale of ['th', 'en'] as const) {
      for (const field of fields) {
        const key = normalizedSearchText(item[locale][field])
        const set = peers[locale][field]
        const matches = set.get(key)
        if (matches) matches.push(item.path)
        else set.set(key, [item.path])
      }
    }
  }

  const grade = (locale: Locale, text: SearchCopy, exclude?: string) => evaluate(locale, text, peers[locale], exclude)
  const rows = source.map(item => ({
    ...item,
    scores: { th: grade('th', item.th, item.path), en: grade('en', item.en, item.path) },
  }))
  return { rows, grade, published: new Map(rows.map(row => [row.path, row])) }
}

export type SeoDirectory = ReturnType<typeof seoDirectory>
export type SeoPage = SeoDirectory['rows'][number]
