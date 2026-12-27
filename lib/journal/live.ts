import { cache } from 'react'
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache'
import { serviceParams } from '@/lib/content/services'
import { getArticles, publishedDocuments } from '@/lib/content/journal'
import { loadCatalog, publicDocuments } from '@/lib/studio/catalog'
import { configuredStorage } from '@/lib/studio/storage'
import type { Locale } from '@/lib/i18n'

const tag = 'journal-public-v2'
const source = process.env.VERCEL_ENV === 'production' ? 'production' : 'sandbox'

// Cache only the public projection. Passwords, draft text, history and trash never enter Next's data cache.
const cachedJournal = unstable_cache(async () => {
  const store = configuredStorage()
  if (!store) return { articles: publishedDocuments(), verification: null }
  const { value } = await loadCatalog(store)
  const proofs = value.verification
  return {
    articles: publicDocuments(value),
    verification: proofs ? { google: proofs.google, bing: proofs.bing } : null,
  }
}, [tag, source], { tags: [tag], revalidate: 300 })

export const liveArticles = cache(async (locale: Locale) => {
  // The seed is part of the build. Only remote or sandbox edits need Next's shared data cache.
  if (!configuredStorage()) return getArticles(locale)
  return getArticles(locale, (await cachedJournal()).articles)
})

export async function publicVerification() {
  return configuredStorage() ? (await cachedJournal()).verification : null
}

export function refreshVerification() {
  revalidateTag(tag, { expire: 0 })
  revalidatePath('/')
  revalidatePath('/th')
}

export function refreshJournal(slug: string) {
  revalidateTag(tag, { expire: 0 })
  for (const prefix of ['', '/th']) {
    // A link can be removed or moved to another service in the same edit.
    for (const service of serviceParams()) revalidatePath(prefix + '/services/' + service.slug)
    revalidatePath(prefix || '/')
    revalidatePath(prefix + '/journal')
    revalidatePath(prefix + '/journal/feed.xml')
    revalidatePath(prefix + '/journal/' + slug)
    revalidatePath('/journal-card/' + (prefix ? 'th' : 'en') + '/' + slug)
  }
  revalidatePath('/sitemap.xml')
  revalidatePath('/llms.txt')
  revalidatePath('/th/llms.txt')
}
