import { notFound } from 'next/navigation'
import { liveArticles } from '@/lib/journal/live'
import { serviceFor } from '@/lib/content/services'
import { getProjectStories } from '@/lib/data/featured-projects'
import { localPath, type Locale } from '@/lib/i18n'
import { SITE_URL } from '@/lib/constants'
import { pageMetadata } from '@/lib/seo'

export function projectParams() {
  return getProjectStories('en').map(({ slug }) => ({ slug }))
}

export function projectMetadata(slug: string, locale: Locale) {
  const story = getProjectStories(locale).find(p => p.slug === slug)
  if (!story) notFound()
  return pageMetadata({
    title: story.title + ' — ' + story.label,
    image: { url: '/share-card/' + locale + '/projects/' + slug, alt: story.title + ' — ' + story.headline },
    path: '/projects/' + slug, description: story.description,
  }, locale)
}

export function serviceMetadata(slug: string, locale: Locale) {
  const service = serviceFor(slug, locale)
  if (!service) notFound()
  const project = getProjectStories(locale).find(p => service.exampleHref === '/projects/' + p.slug)
  return pageMetadata({
    title: service.heading, description: service.summary, path: '/services/' + slug,
    image: project ? { url: '/share-card/' + locale + '/services/' + slug, alt: service.heading + ' · ' + project.title } : undefined,
  }, locale)
}

export async function articleParams() {
  return (await liveArticles('en')).map(({ slug }) => ({ slug }))
}

export async function articleMetadata(slug: string, locale: Locale) {
  const article = (await liveArticles(locale)).find(item => item.slug === slug)
  if (!article) notFound()
  const metadata = pageMetadata({ title: article.title, description: article.summary, path: '/journal/' + slug }, locale)
  const images = [{ url: '/journal-card/' + locale + '/' + slug, width: 1200, height: 630, alt: article.title }]
  return {
    ...metadata,
    keywords: article.tags,
    openGraph: {
      ...metadata.openGraph, type: 'article', images, publishedTime: article.date,
      authors: [SITE_URL + localPath(locale, '/about')],
      modifiedTime: article.updated || undefined, section: article.topic, tags: article.tags,
    },
    twitter: { ...metadata.twitter, images },
  }
}
