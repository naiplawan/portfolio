import { cache } from 'react'
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache'
import { serviceParams } from '@/lib/content/services'
import { getArticles, publishedDocuments } from '@/lib/content/journal'
import { loadCatalog, publicDocuments, publicPages } from '@/lib/studio/catalog'
import { configuredStorage } from '@/lib/studio/storage'
import { localPath, type Locale } from '@/lib/i18n'

const tag = 'journal-public-v4'
const source = process.env.VERCEL_ENV === 'production' ? 'production' : 'sandbox'

// Cache only the public projection. Passwords, draft text, history and trash never enter Next's data cache.
const cachedJournal = unstable_cache(async () => {
  const store = configuredStorage()
  if (!store) return { articles: publishedDocuments(), pages: [], verification: null, site: null }
  const { value } = await loadCatalog(store)
  const proofs = value.verification
  return {
    site: value.site?.published ?? null,
    articles: publicDocuments(value),
    pages: publicPages(value),
    verification: proofs ? { google: proofs.google, bing: proofs.bing } : null,
  }
}, [tag, source], { tags: [tag], revalidate: 300 })
const current = cache(cachedJournal)

export const liveSite = cache(async () => configuredStorage() ? (await current()).site ?? undefined : undefined)

export function refreshSite() {
  revalidateTag(tag, { expire: 0 })
  revalidatePath('/', 'layout')
}

export const liveArticles = cache(async (locale: Locale) => {
  // The seed is part of the build. Only remote or sandbox edits need Next's shared data cache.
  if (!configuredStorage()) return getArticles(locale)
  return getArticles(locale, (await current()).articles)
})

export async function publicVerification() {
  return configuredStorage() ? (await current()).verification : null
}

export async function livePages() {
  return configuredStorage() ? (await current()).pages : []
}

export async function liveSettings(path: string, locale: Locale) {
  return (await livePages()).find(page => page.path === path)?.published[locale]
}

export function refreshPage(path: string) {
  revalidateTag(tag, { expire: 0 })
  revalidatePath(path)
  revalidatePath(localPath('th', path))
  revalidatePath('/llms.txt')
  revalidatePath('/th/llms.txt')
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
