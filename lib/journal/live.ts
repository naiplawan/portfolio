import { cache } from 'react'
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache'
import { getArticles, publishedDocuments } from '@/lib/content/journal'
import { loadCatalog, publicDocuments } from '@/lib/studio/catalog'
import { configuredStorage } from '@/lib/studio/storage'
import type { Locale } from '@/lib/i18n'

const tag = 'journal-public-v1'
const source = process.env.VERCEL_ENV === 'production' ? 'production' : 'sandbox'

// Cache only the public projection. Passwords, draft text, history and trash never enter Next's data cache.
const cachedDocuments = unstable_cache(async () => {
  const store = configuredStorage()
  return store ? publicDocuments((await loadCatalog(store)).value) : publishedDocuments()
}, [tag, source], { tags: [tag], revalidate: 300 })

export const liveArticles = cache(async (locale: Locale) => {
  // The seed is part of the build. Only remote or sandbox edits need Next's shared data cache.
  if (!configuredStorage()) return getArticles(locale)
  return getArticles(locale, await cachedDocuments())
})

export function refreshJournal(slug: string) {
  revalidateTag(tag, { expire: 0 })
  for (const prefix of ['', '/th']) {
    revalidatePath(prefix || '/')
    revalidatePath(prefix + '/journal')
    revalidatePath(prefix + '/journal/feed.xml')
    revalidatePath(prefix + '/journal/' + slug)
    revalidatePath('/journal-card/' + (prefix ? 'th' : 'en') + '/' + slug)
  }
  revalidatePath('/sitemap.xml')
  revalidatePath('/llms.txt')
}
