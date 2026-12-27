import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import type { Locale } from '@/lib/i18n'
import { articleSchema, articleSlug, localize, type Document } from '@/lib/journal/model'

export { articleDate, type Article } from '@/lib/journal/model'

const directory = path.join(process.cwd(), 'content', 'journal')

/** Enumerate filenames on the server. Drafts never enter public page props or metadata. */
export function publishedDocuments(): Document[] {
  return readdirSync(directory)
    .filter(file => file.endsWith('.json'))
    .flatMap(file => {
      const slug = file.slice(0, -5)
      if (!articleSlug.test(slug)) throw new Error(`Invalid journal filename: ${file}`)
      const parsed = articleSchema.safeParse(JSON.parse(readFileSync(path.join(directory, file), 'utf8')))
      if (!parsed.success) throw new Error(`content/journal/${file}\n${z.prettifyError(parsed.error)}`)
      return parsed.data.status === 'published' ? [{ slug, entry: parsed.data }] : []
    })
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || a.slug.localeCompare(b.slug))
}

export function getArticles(locale: Locale) {
  const docs = publishedDocuments()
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
