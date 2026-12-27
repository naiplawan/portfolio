import { notFound } from 'next/navigation'
import { liveArticles } from '@/lib/journal/live'
import { getProjectStories } from '@/lib/data/featured-projects'
import type { Locale } from '@/lib/i18n'
import { pageMetadata } from '@/lib/seo'

export function projectParams() {
  return getProjectStories('en').map(({ slug }) => ({ slug }))
}

export function projectMetadata(slug: string, locale: Locale) {
  const story = getProjectStories(locale).find(p => p.slug === slug)
  if (!story) notFound()
  return pageMetadata({
    title: story.title + (locale === 'th' ? ' — กรณีศึกษา' : ' — Case study'),
    path: '/projects/' + slug, description: story.description,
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
      modifiedTime: article.updated || undefined, section: article.topic, tags: article.tags,
    },
    twitter: { ...metadata.twitter, images },
  }
}
