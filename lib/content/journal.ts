import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import type { Locale } from '@/lib/i18n'
import { articleSchema, articleSlug, localize, type Document } from '@/lib/journal/model'

export { articleDate, type Article } from '@/lib/journal/model'

const directory = path.join(process.cwd(), 'content', 'journal')

/** Original bilingual seed files for initialization, local tests and isolated previews. */
export function seedDocuments(): Document[] {
  return readdirSync(directory)
    .filter(file => file.endsWith('.json'))
    .flatMap(file => {
      const slug = file.slice(0, -5)
      if (!articleSlug.test(slug)) throw new Error(`Invalid journal filename: ${file}`)
      const parsed = articleSchema.safeParse(JSON.parse(readFileSync(path.join(directory, file), 'utf8')))
      if (!parsed.success) throw new Error(`content/journal/${file}\n${z.prettifyError(parsed.error)}`)
      return [{ slug, entry: parsed.data }]
    })
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || a.slug.localeCompare(b.slug))
}

export function publishedDocuments() {
  return seedDocuments().filter(file => file.entry.status === 'published')
}

export function getArticles(locale: Locale, docs = publishedDocuments()) {
  const published = new Set(docs.map(post => '/journal/' + post.slug))
  return docs.map(doc => {
    const post = localize(doc, locale)
    // An archived article can still have inbound links in older posts.
    const links = post.links.filter(({ href }) => {
      const path = href.split(/[?#]/, 1)[0].replace(/\/$/, '')
      return !path.startsWith('/journal/') || path === '/journal/feed.xml' || published.has(path)
    })
    return { ...post, links }
  })
}
