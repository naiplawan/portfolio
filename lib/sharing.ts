import { z } from 'zod'
import type { Locale } from './i18n'
import { pageTitle } from './page-title'
import { categories } from './journal/options'

export const limits = { title: 126, description: 280, alt: 300, headline: 100, caption: 80 }
export const artwork = {
  lab: { th: 'ห้องแล็บ', en: '3D lab' },
  dna: { th: 'ดีเอ็นเอ', en: 'DNA' },
  terminal: { th: 'คอมพิวเตอร์', en: 'Computer' },
}
const line = (max: number) => z.string().max(max).refine(value => !/\p{Cc}/u.test(value.replace(/[\n\r\t]/g, '')))
const design = z.strictObject({
  kind: z.literal('design'), art: z.enum(['lab', 'dna', 'terminal']),
  headline: line(limits.headline), caption: line(limits.caption),
})
const upload = z.strictObject({ kind: z.literal('upload'), id: z.uuid() })

// The editor can only change display copy and artwork. The router owns the URL, language and indexing.
export const sharingSchema = z.strictObject({
  title: line(limits.title).optional(), description: line(limits.description).optional(),
  socialTitle: line(limits.title).optional(), socialDescription: line(limits.description).optional(),
  alt: line(limits.alt).optional(), image: z.discriminatedUnion('kind', [design, upload]).optional(),
})
export type Sharing = z.infer<typeof sharingSchema>
export const sharePair = z.strictObject({ en: sharingSchema, th: sharingSchema })
export type SharePair = z.infer<typeof sharePair>
export const emptyPair = (): SharePair => ({ en: {}, th: {} })

export const pagePathSchema = z.string().max(110).regex(/^\/(?:about|booking|contact|journal|(?:services|projects)(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?)?$/)
export const pageRecord = z.object({
  path: pagePathSchema, revision: z.uuid(), published: sharePair, draft: sharePair.optional(), changed: z.iso.datetime(),
})
export type PageRecord = z.infer<typeof pageRecord>
export const pageEdit = z.strictObject({
  action: z.enum(['savePage', 'publishPage', 'discardPage']), path: pagePathSchema,
  revision: z.uuid().nullable(), value: sharePair,
})
export type PageEdit = z.infer<typeof pageEdit>
export const uploadRecord = z.object({ id: z.uuid(), added: z.iso.datetime() })
export type SavedImage = z.infer<typeof uploadRecord>
export const removeImage = z.strictObject({ action: z.literal('removeImage'), id: z.uuid() })

export type SearchCopy = { title: string; description: string }
export type PageDefaults = SearchCopy & { image: { url: string; alt: string } }
export type SitePage = { path: string; group: 'main' | 'projects' | 'services' } & Record<Locale, PageDefaults>
export type SharingIndex = { pages: SitePage[]; images: Record<string, string> }

// Authenticated previews receive only the fields that are actually drawn.
export const previewRequest = z.strictObject({
  locale: z.enum(['en', 'th']),
  image: z.discriminatedUnion('kind', [
    design.extend({ headline: line(limits.title) }),
    z.strictObject({
      kind: z.literal('journal'), title: line(limits.title), date: line(10),
      category: z.enum(Object.keys(categories) as (keyof typeof categories)[]),
      tags: z.array(line(32)).max(3),
    }),
  ]),
})
export type CardPreview = z.infer<typeof previewRequest>['image']

// Keep draft text on our server. next/og otherwise requests remote fallback fonts
// or emoji for missing glyphs. This is the union of the bundled Latin and Thai subsets.
const glyphRanges = [
  '\u0300-\u0301\u0303-\u0304\u0308\u0331', // Combining marks
  '\r\n\t\u0020-\u007e', // English
  '\u00a0-\u00a3\u00a5\u00a7-\u00ab\u00ae-\u00b0\u00b4\u00b6-\u00b8\u00ba-\u00bb\u00bf-\u00ff',
  '\u0131\u0152-\u0153\u02bc\u02c6\u02d7\u02da\u02dc',
  '\u0e01-\u0e3a\u0e3f-\u0e5b', // Thai
  '\u200b-\u200d\u2013-\u2014\u2018-\u201a\u201c-\u201e\u2022\u2026\u2039-\u203a\u20ac\u2122\u2212\u25cc',
]
const missingGlyphs = new RegExp('[^' + glyphRanges.join('') + ']+', 'gu')

export function artworkText(value: string) {
  return value.normalize('NFC').replace(missingGlyphs, '…')
}

export function hasMissingGlyphs(image: CardPreview) {
  const labels = image.kind === 'design' ? [image.headline, image.caption] : [image.title, ...image.tags]
  return labels.some(value => artworkText(value) !== value.normalize('NFC'))
}

export function cleanSharing(value: Sharing = {}): Sharing {
  const trimmed: Sharing = {}
  for (const key of ['title', 'description', 'socialTitle', 'socialDescription', 'alt'] as const) {
    const text = value[key]?.trim().replace(/\s+/g, ' ')
    if (text) trimmed[key] = text
  }
  const image = value.image
  if (image) trimmed.image = image.kind === 'design'
    ? { ...image, headline: image.headline.trim(), caption: image.caption.trim() } : image
  return trimmed
}

export function hasSharing(value?: Sharing) {
  return Object.keys(cleanSharing(value)).length > 0
}

export function articleCopy(copy: { title: string; summary: string }): SearchCopy {
  return { title: copy.title.trim() ? pageTitle(copy.title.trim()) : '', description: copy.summary.trim() }
}

export function articleAlt(title: string, locale: Locale) {
  return title + ' — ' + (locale === 'th' ? 'นักวิทยาศาสตร์กับแบบจำลองดีเอ็นเอและคอมพิวเตอร์'
    : 'A scientist with a DNA model and computer')
}

export function displayCopy(base: SearchCopy, value?: Sharing) {
  const options = cleanSharing(value)
  const title = options.title || base.title
  const description = options.description || base.description
  const socialTitle = options.socialTitle || title
  const socialDescription = options.socialDescription || description
  const image = options.image?.kind === 'design'
    ? { ...options.image, headline: options.image.headline || socialTitle }
    : options.image
  return { title, description, socialTitle, socialDescription, image }
}

export function imageDescription(locale: Locale, base: string, copy: ReturnType<typeof displayCopy>, value?: Sharing) {
  const { image } = copy
  return cleanSharing(value).alt || (image?.kind === 'upload' ? copy.socialTitle :
    image?.kind === 'design' ? image.headline + ' — ' + artwork[image.art][locale] : base)
}
