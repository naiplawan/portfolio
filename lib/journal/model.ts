import { z } from 'zod'
import type { Locale } from '@/lib/i18n'
import { sharingSchema } from '@/lib/sharing'
import { articleSlug, categories, demos, languages, visuals } from './options'

export * from './options'

const keys = <T extends object>(obj: T) => Object.keys(obj) as (keyof T & string)[]
const text = z.string().trim().min(1)
export function isArticleLink(value: string) {
  if (value.startsWith('/')) {
    return /^\/(?!\/|th(?:\/|$))[a-z0-9/-]*(?:\?[\w&=.%+-]+)?(?:#[\w-]+)?$/.test(value)
  }
  if (!value.startsWith('https://')) return false
  try {
    const url = new URL(value)
    return Boolean(url.hostname) && !url.username && !url.password
  } catch { return false }
}
const fields = z.object({
  sharing: sharingSchema.optional(),
  title: text.max(126),
  topic: text.max(54),
  summary: text.max(200),
  answer: text.max(660),
  measurement: z.string().trim().max(36),
  caption: z.string().trim().max(240),
  sections: z.array(z.object({
    heading: text.max(144), body: text.max(14000),
    language: z.enum(keys(languages)), code: z.string().max(12000),
  })).min(1).max(36),
  links: z.array(z.object({
    label: text.max(140),
    href: text.max(2048).refine(isArticleLink),
  })).max(12),
})
type Copy = z.infer<typeof fields>
function validCopy(copy: Copy) {
  return Boolean(copy.measurement) === Boolean(copy.caption) &&
    new Set(copy.sections.map(s => s.heading)).size === copy.sections.length
}
const copyError = 'Pair the measurement with a caption and use different section headings'
export const articleSchema = fields.extend({
  status: z.enum(['draft', 'published']),
  // Existing posts use the curated links until the owner makes an explicit selection.
  serviceSlugs: z.array(z.string().max(72).regex(articleSlug)).max(12)
    .refine(items => new Set(items).size === items.length).optional(),
  category: z.enum(keys(categories)),
  visual: z.enum(keys(visuals)),
  demo: z.enum(keys(demos)),
  featured: z.boolean(),
  date: z.iso.date(), updated: z.iso.date().nullish(),
  tags: z.array(text.max(32)).min(1).max(8)
    .refine(tags => new Set(tags.map(t => t.toLowerCase())).size === tags.length, 'Duplicate tags'),
  th: fields.refine(validCopy, copyError),
}).refine(validCopy, copyError)
  .refine(post => !post.updated || post.updated >= post.date, { path: ['updated'], message: 'Update must follow publication' })
export type Entry = z.infer<typeof articleSchema>
export type Document = { slug: string; entry: Entry }

export function localize({ slug, entry }: Document, locale: Locale) {
  const { th, category, visual, demo, featured, date, updated, tags, status, serviceSlugs, ...en } = entry
  const copy = locale === 'th' ? th : en
  const raw = copy.answer + ' ' + copy.sections.map(s => s.heading + ' ' + s.body + ' ' + s.code).join(' ')
  let words = 0
  for (const word of new Intl.Segmenter(locale, { granularity: 'word' }).segment(raw)) {
    if (word.isWordLike) words++
  }
  const minutes = Math.max(1, Math.ceil(words / (locale === 'th' ? 160 : 200)))
  return { slug, category, visual, demo, featured, date, updated, tags, status, minutes, serviceSlugs, ...copy }
}
export type Article = ReturnType<typeof localize>
export function linkedService(
  post: { slug: string; serviceSlugs?: string[] },
  service: { slug: string; guides: string[] },
) {
  return post.serviceSlugs?.includes(service.slug) ?? service.guides.includes(post.slug)
}

export type Summary = Omit<Article, 'sections' | 'answer' | 'links' | 'serviceSlugs' | 'sharing'>
export function summarize(article: Article): Summary {
  const { slug, category, visual, demo, featured, date, updated, tags, status, minutes, measurement, caption, title, topic, summary } = article
  return { slug, category, visual, demo, featured, date, updated, tags, status, minutes, measurement, caption, title, topic, summary }
}
export function relatedTo(current: Article, all: Article[]) {
  const tags = new Set(current.tags.map(t => t.toLowerCase()))
  const score = (post: Article) => Number(post.category === current.category) +
    2 * post.tags.filter(t => tags.has(t.toLowerCase())).length
  return all.filter(p => p.slug !== current.slug).sort((a, b) => score(b) - score(a)).slice(0, 3)
}
