import { notFound } from 'next/navigation'
import { getArticles } from '@/lib/content/journal'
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

export function articleParams() {
  return getArticles('en').map(({ slug }) => ({ slug }))
}

export function articleMetadata(slug: string, locale: Locale) {
  const article = getArticles(locale).find(item => item.slug === slug)
  if (!article) notFound()
  const metadata = pageMetadata({ title: article.title, description: article.summary, path: '/journal/' + slug }, locale)
  return { ...metadata, openGraph: { ...metadata.openGraph, type: 'article', publishedTime: article.date } }
}
