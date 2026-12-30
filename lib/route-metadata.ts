import { liveSite } from '@/lib/journal/live'
import { notFound } from 'next/navigation'
import { liveArticles, liveSettings, publicVerification } from '@/lib/journal/live'
import type { MainPath } from '@/lib/share-images'
import { getProjectStories } from '@/lib/data/featured-projects'
import { localPath, type Locale } from '@/lib/i18n'
import { SITE_URL } from '@/lib/constants'
import { articleInput, siteInput } from '@/lib/share-pages'
import { homeMetadata, pageMetadata, pageSeo } from '@/lib/seo'

export function projectParams() {
  return getProjectStories('en').map(({ slug }) => ({ slug }))
}

export async function mainMetadata(path: MainPath, locale: Locale) {
  const settings = await liveSettings(path, locale)
  return path === '/' ? homeMetadata(locale, await publicVerification(), settings) : pageSeo(path, locale, settings)
}

async function detailMetadata(path: string, locale: Locale) {
  const data = siteInput(path, locale, await liveSite())
  if (!data) notFound()
  return pageMetadata(data, locale, await liveSettings(path, locale))
}

export function projectMetadata(slug: string, locale: Locale) {
  return detailMetadata('/projects/' + slug, locale)
}

export function serviceMetadata(slug: string, locale: Locale) {
  return detailMetadata('/services/' + slug, locale)
}

export async function articleParams() {
  return (await liveArticles('en')).map(({ slug }) => ({ slug }))
}

export async function articleMetadata(slug: string, locale: Locale) {
  const article = (await liveArticles(locale)).find(item => item.slug === slug)
  if (!article) notFound()
  const metadata = pageMetadata(articleInput(article, locale), locale, article.sharing)
  return {
    ...metadata,
    keywords: article.tags,
    openGraph: {
      ...metadata.openGraph, type: 'article', publishedTime: article.date,
      authors: [SITE_URL + localPath(locale, '/about')],
      modifiedTime: article.updated || undefined, section: article.topic, tags: article.tags,
    },
  }
}
