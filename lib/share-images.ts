import { createHash } from 'node:crypto'
import { PROFESSIONAL_INFO } from '@/lib/constants'
import { contentFor } from '@/lib/content'
import { SEO_PAGE_PATHS, type SeoPagePath } from '@/lib/content/schemas'
import type { Locale } from '@/lib/i18n'
import type { Article } from '@/lib/journal/model'
import { articleAlt } from './sharing'

export type MainPath = '/' | SeoPagePath

const illustrations = {
  '/': 'lab', '/about': 'dna', '/projects': 'terminal', '/services': 'lab',
  '/booking': 'terminal', '/contact': 'lab', '/journal': 'terminal',
} as const satisfies Record<MainPath, string>

const descriptions = {
  lab: { en: 'A scientist with a DNA model and computer', th: 'นักวิทยาศาสตร์กับแบบจำลองดีเอ็นเอและคอมพิวเตอร์' },
  dna: { en: 'A DNA double helix and test tubes', th: 'แบบจำลองเกลียวคู่ดีเอ็นเอกับหลอดทดลอง' },
  terminal: { en: 'A retro computer with a green terminal', th: 'คอมพิวเตอร์ย้อนยุคพร้อมหน้าจอเทอร์มินัลสีเขียว' },
}

export function mainCard(path: MainPath, locale: Locale) {
  const { home, seo } = contentFor(locale)
  const title = path === '/'
    ? home.headline.map(item => item.word).join(locale === 'th' ? '' : ' ')
    : seo.pages.find(page => page.path === path)!.title
  const art = illustrations[path]
  const url = path === '/' && locale === 'en' ? '/opengraph-image'
    : '/opengraph-image/' + locale + '/' + (path.slice(1) || 'home')
  return { title, art, url, alt: title + ' — ' + descriptions[art][locale] }
}

export function mainCardParams() {
  return (['en', 'th'] as const).flatMap(locale => [
    ...(locale === 'th' ? [{ locale, section: 'home' }] : []),
    ...SEO_PAGE_PATHS.map(path => ({ locale, section: path.slice(1) })),
  ])
}

/** Only fields drawn on the card affect its URL. An unrelated save keeps the cached preview. */
export function articleCard(article: Article, locale: Locale) {
  const { slug, title, category, date, tags } = article
  const version = createHash('sha256')
    .update(JSON.stringify([PROFESSIONAL_INFO.name, title, category, date, tags.slice(0, 3)]))
    .digest('hex').slice(0, 12)
  return {
    url: '/journal-card/' + locale + '/' + slug + '?v=' + version,
    alt: articleAlt(title, locale),
  }
}
