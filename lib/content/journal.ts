import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { langTag, type Locale } from '@/lib/i18n'
import { articleSchema, SLUG_PATTERN } from './schemas'

const directory = path.join(process.cwd(), 'content', 'journal')

/** Read only files enumerated on disk, never a path supplied by a visitor. */
export function getArticles(locale: Locale) {
  return readdirSync(directory)
    .filter(file => file.endsWith('.json'))
    .map(file => {
      const slug = file.slice(0, -5)
      if (!SLUG_PATTERN.test(slug)) throw new Error(`Invalid journal filename: ${file}`)
      const parsed = articleSchema.safeParse(JSON.parse(readFileSync(path.join(directory, file), 'utf8')))
      if (!parsed.success) throw new Error(`content/journal/${file}\n${z.prettifyError(parsed.error)}`)
      const { date, th, ...en } = parsed.data
      return { slug, date, ...(locale === 'th' ? th : en) }
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
}

export type Article = ReturnType<typeof getArticles>[number]

export function articleDate(date: string, locale: Locale) {
  return new Date(date).toLocaleDateString(langTag[locale], {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', calendar: 'gregory',
  })
}
