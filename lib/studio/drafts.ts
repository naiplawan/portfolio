import { z } from 'zod'
import { articleSchema, articleSlug, categories, demos, languages, visuals, type Document, type Entry } from '@/lib/journal/model'
import type { Locale } from '@/lib/i18n'
import { articleCopy, displayCopy, sharingSchema } from '@/lib/sharing'

export type Section = Entry['sections'][number]
export type Translation = Entry['th']
export type Draft = Document & {
  id: string
  original: Entry | null
  saved: string
  at?: string
  base: string | null
  revision: string | null
}

export const section = (): Section => ({ heading: '', body: '', code: '', language: 'typescript' })
const blank = (): Translation => ({
  topic: '', title: '', summary: '', answer: '', measurement: '', caption: '',
  sections: [section()], links: [],
})
export function newEntry(): Entry {
  const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' })
  return {
    ...blank(), date, status: 'published', th: blank(), featured: false,
    category: 'engineering', visual: 'window', demo: 'none', tags: [],
  }
}

// A private draft can be incomplete. Its structure still has to be safe to edit.
const text = z.string().max(100_000)
const copy = z.object({
  sharing: sharingSchema.optional(),
  title: text, topic: text, summary: text, answer: text, measurement: text, caption: text,
  sections: z.array(z.object({
    heading: text, body: text, code: text, language: articleSchema.shape.sections.element.shape.language,
  })).min(1).max(36),
  links: z.array(z.object({ label: text, href: text })).max(12),
})
export const draftEntry = copy.extend({
  date: text, status: articleSchema.shape.status, featured: z.boolean(), category: articleSchema.shape.category,
  visual: articleSchema.shape.visual, demo: articleSchema.shape.demo, tags: z.array(text),
  updated: text.nullish(), th: copy, serviceSlugs: articleSchema.shape.serviceSlugs,
})
// Legacy browser-only drafts can be copied into the signed-in workspace.
const legacy = z.object({
  id: z.string().regex(/^[\w-]+$/), saved: z.iso.datetime(), slug: text,
  entry: draftEntry, original: articleSchema.nullable(),
})

const prefix = 'journal-studio.v1.'
export function legacyDrafts() {
  const items: z.infer<typeof legacy>[] = []
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue
      try { items.push(legacy.parse(JSON.parse(localStorage.getItem(key) || ''))) } catch { continue }
    }
  } catch { return [] }
  return items.sort((a, b) => b.saved.localeCompare(a.saved))
}

const normalized = (text: string) => text.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()

// Editorial guidance only. The owner decides when shared copy is intentional.
function searchNotes(slug: string, entry: Entry, articles: Document[]) {
  const live = articles.filter(post => post.entry.status === 'published' && post.slug !== slug)
  return (['th', 'en'] as const).flatMap(locale => {
    const copy = locale === 'th' ? entry.th : entry
    const messages: { label: string; locale: Locale; sharing?: boolean }[] = []
    const search = (part: Translation) => displayCopy(articleCopy(part), part.sharing)
    const active = search(copy)
    for (const key of ['title', 'description'] as const) {
      const value = normalized(active[key])
      const match = live.find(({ entry }) => normalized(search(locale === 'th' ? entry.th : entry)[key]) === value)
      if (!match) continue
      const custom = copy.sharing?.[key]?.trim()
      const label = custom ? (key === 'title' ? 'ชื่อสำหรับผลค้นหา' : 'คำอธิบายสำหรับผลค้นหา') :
        (key === 'title' ? 'ชื่อเรื่อง' : 'คำโปรย')
      messages.push({ locale, label: label + 'ซ้ำกับ ' + match.slug, ...(custom && { sharing: true }) })
    }
    if (normalized(copy.summary) === normalized(copy.answer)) {
      messages.push({ locale, label: 'คำโปรยกับคำตอบสั้นเหมือนกัน ลองใช้คำโปรยบอกสิ่งที่ผู้อ่านจะได้ แล้วตอบคำถามในสรุป' })
    }
    return messages
  })
}

export function validate(item: Draft, articles: Document[]) {
  const issues: { label: string; locale?: Locale }[] = []
  const slug = item.slug
  if (!articleSlug.test(slug) || slug.length > 86) issues.push({ label: 'URL ต้องใช้ a–z ตัวเล็ก เลข และขีดกลาง ไม่เกิน 86 ตัว' })
  if (!item.base && articles.some(p => p.slug === slug)) issues.push({ label: 'URL นี้มีบทความแล้ว กรุณาเปลี่ยน URL' })
  if (!item.base && item.entry.status === 'draft') issues.push({ label: 'สำหรับบทความใหม่ ให้บันทึกร่างหรือเปิดเผยแพร่' })
  const result = articleSchema.safeParse(item.entry)
  if (!result.success) {
    for (const issue of result.error.issues) {
      const th = issue.path[0] === 'th'
      const path = issue.path.slice(th ? 1 : 0)
      const key = String(path[0] || '')
      const common: Record<string, string> = {
        serviceSlugs: 'ตรวจรายการบริการที่เกี่ยวข้อง',
        date: 'ตรวจวันที่เผยแพร่', updated: 'วันที่แก้ไขต้องไม่ก่อนวันเผยแพร่', tags: 'ใส่แท็ก 1–8 คำ ไม่ซ้ำกัน คำละไม่เกิน 32 ตัวอักษร',
      }
      const fields: Record<string, string> = {
        sharing: 'ตรวจข้อมูล SEO และภาพแชร์ของภาษานี้',
        topic: 'ใส่หัวข้อย่อย ไม่เกิน 54 ตัวอักษร', title: 'ใส่ชื่อเรื่อง ไม่เกิน 126 ตัวอักษร',
        summary: 'ใส่คำโปรย ไม่เกิน 200 ตัวอักษร', answer: 'ใส่สรุปสั้น ๆ ไม่เกิน 660 ตัวอักษร',
        measurement: 'ค่าที่วัดได้ยาวเกิน 36 ตัวอักษร', caption: 'คำอธิบายผลยาวเกิน 240 ตัวอักษร',
        sections: 'ตรวจชื่อหัวข้อและเนื้อหาตอนที่ ' + (Number(path[1] || 0) + 1),
        links: 'ตรวจชื่อและลิงก์ที่ ' + (Number(path[1] || 0) + 1) + ' ใช้ https:// หรือเส้นทางในเว็บ',
      }
      if (common[key]) issues.push({ label: common[key] })
      else issues.push({ locale: th ? 'th' : 'en', label: fields[key] || 'ตรวจหัวข้อซ้ำ หรือกรอกค่าที่วัดได้พร้อมคำอธิบาย' })
    }
  }
  if (result.success && item.original && JSON.stringify(result.data) === JSON.stringify(item.original)) {
    issues.push({ label: 'ยังไม่มีการเปลี่ยนแปลงจากฉบับที่บันทึกไว้' })
  }
  return { issues: issues.filter((v, i) => issues.findIndex(a => a.label === v.label && a.locale === v.locale) === i),
    clean: result.success && !issues.length ? result.data : null,
    notes: result.success && !issues.length ? searchNotes(slug, result.data, articles) : [] }
}

export function serialize(entry: Entry) {
  return JSON.stringify(entry, null, 2) + '\n'
}

export const coverLabels: Record<keyof typeof visuals, string> = {
  lab: 'แล็บ 3D', dna: 'ดีเอ็นเอ', terminal: 'คอมพิวเตอร์', window: 'เบราว์เซอร์', budget: 'เครื่องคิดเลข',
  stack: 'ชั้นข้อมูล', chart: 'กราฟ', globe: 'โลก', bio: 'กล้องจุลทรรศน์', build: 'ขั้นตอน CI/CD',
}
export const demoLabels: Record<keyof typeof demos, string> = {
  none: 'ไม่แสดง', lab: 'ห้องแล็บ 3D', pixel: 'แอนิเมชัน SVG', budget: 'งบทำเว็บ', cafe: 'ต้นทุนคาเฟ่', locale: 'URL ภาษา',
}
export const categoryLabels: Record<keyof typeof categories, string> = Object.fromEntries(
  Object.entries(categories).map(([key, value]) => [key, value.th])
) as Record<keyof typeof categories, string>
export { languages }
