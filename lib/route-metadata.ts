import { notFound } from 'next/navigation'
import { liveArticles } from '@/lib/journal/live'
import { serviceFor } from '@/lib/content/services'
import { getProjectStories } from '@/lib/data/featured-projects'
import { localPath, type Locale } from '@/lib/i18n'
import { SITE_URL } from '@/lib/constants'
import { articleCard } from '@/lib/share-images'
import { pageMetadata } from '@/lib/seo'

export function projectParams() {
  return getProjectStories('en').map(({ slug }) => ({ slug }))
}

export function projectMetadata(slug: string, locale: Locale) {
  const story = getProjectStories(locale).find(p => p.slug === slug)
  if (!story) notFound()
  return pageMetadata({
    title: story.title + ' — ' + story.label,
    image: {
      url: '/share-card/' + locale + '/projects/' + slug,
      alt: (locale === 'th' ? 'หน้าจอ ' : 'Screenshot of ') + story.title + ' — ' + story.headline,
    },
    path: '/projects/' + slug, description: story.description,
  }, locale)
}

export function serviceMetadata(slug: string, locale: Locale) {
  const service = serviceFor(slug, locale)
  if (!service) notFound()
  return pageMetadata({
    title: service.heading, description: service.summary, path: '/services/' + slug,
    image: { url: '/share-card/' + locale + '/services/' + slug, alt: service.heading + ' — ' + service.exampleName },
  }, locale)
}

export async function articleParams() {
  return (await liveArticles('en')).map(({ slug }) => ({ slug }))
}

export async function articleMetadata(slug: string, locale: Locale) {
  const article = (await liveArticles(locale)).find(item => item.slug === slug)
  if (!article) notFound()
  const metadata = pageMetadata({
    title: article.title, description: article.summary, path: '/journal/' + slug, image: articleCard(article, locale),
  }, locale)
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
