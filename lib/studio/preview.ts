import type { Locale } from '@/lib/i18n'
import type { Document } from '@/lib/journal/model'
import { articleAlt, articleCopy, type CardPreview, type PageDefaults } from '@/lib/sharing'

export type PreviewSource = PageDefaults & {
  path: string
  journal?: Extract<CardPreview, { kind: 'journal' }>
}

export function journalSource({ entry, slug }: Document, locale: Locale): PreviewSource {
  const copy = locale === 'th' ? entry.th : entry
  const title = copy.title.trim().slice(0, 126) || (locale === 'th' ? 'ชื่อบทความ' : 'Article title')
  return {
    ...articleCopy(copy), path: '/journal/' + (slug || '…'),
    image: { url: '', alt: articleAlt(title, locale) },
    journal: {
      kind: 'journal', title, category: entry.category, date: entry.date.slice(0, 10),
      tags: entry.tags.slice(0, 3).map(tag => tag.trim().slice(0, 32)),
    },
  }
}
