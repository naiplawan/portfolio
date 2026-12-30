import { createHash } from 'node:crypto'
import { contentFor } from '@/lib/content'
import { SEO_PAGE_PATHS } from '@/lib/content/schemas'
import { serviceFor, serviceParams } from '@/lib/content/services'
import { getProjectStories } from '@/lib/data/featured-projects'
import { localPath, type Locale } from '@/lib/i18n'
import { localize, type Article, type Document } from '@/lib/journal/model'
import { pageTitle } from '@/lib/page-title'
import { articleCard, mainCard, type MainPath } from '@/lib/share-images'
import { articleCopy, displayCopy, imageDescription, type PageDefaults, type SharePair, type Sharing, type SharingIndex, type SitePage } from '@/lib/sharing'

export type PageInput = PageDefaults & { path: string }

export function mainInput(path: MainPath, locale: Locale): PageInput {
  const { seo } = contentFor(locale)
  const copy = path === '/' ? { title: seo.homeTitle, description: seo.defaultDescription }
    : seo.pages.find(page => page.path === path)
  if (!copy) throw new Error('Missing page metadata for ' + path)
  const { url, alt } = mainCard(path, locale)
  return { path, title: path === '/' ? copy.title : pageTitle(copy.title), description: copy.description, image: { url, alt } }
}

export function articleInput(article: Article, locale: Locale): PageInput {
  return { path: '/journal/' + article.slug, ...articleCopy(article), image: articleCard(article, locale) }
}

export function siteInput(path: string, locale: Locale, site?: import('./studio/control').Site): PageInput | undefined {
  const main = (['/', ...SEO_PAGE_PATHS] as const).find(item => item === path)
  if (main) return mainInput(main, locale)
  if (path.startsWith('/projects/')) {
    const story = getProjectStories(locale, site).find(p => '/projects/' + p.slug === path)
    if (!story) return
    return {
      path, title: pageTitle(story.title + ' — ' + story.label), description: story.description,
      image: {
        url: '/share-card/' + locale + path,
        alt: (locale === 'th' ? 'หน้าจอ ' : 'Screenshot of ') + story.title + ' — ' + story.headline,
      },
    }
  }
  if (path.startsWith('/services/')) {
    const service = site?.[locale].services.offers.find(item => '/services/' + item.slug === path) ?? serviceFor(path.slice('/services/'.length), locale)
    if (!service) return
    return {
      path, title: pageTitle(service.heading), description: service.summary,
      image: { url: '/share-card/' + locale + path, alt: service.heading + ' — ' + service.exampleName },
    }
  }
  return undefined
}

// Use the exact same underlying content for Studio placeholders, resets and the public tags.
export function sitePages(site?: import('./studio/control').Site): SitePage[] {
  const paths = ['/', ...SEO_PAGE_PATHS,
    ...getProjectStories('en').map(p => '/projects/' + p.slug),
    ...serviceParams().map(p => '/services/' + p.slug)]
  return paths.map(path => ({
    path, en: siteInput(path, 'en', site)!, th: siteInput(path, 'th', site)!,
    group: path.startsWith('/services/') ? 'services' : path.startsWith('/projects/') ? 'projects' : 'main',
  }))
}

export function sharingIndex(published: { path: string; published: SharePair }[], posts: Document[], site?: import('./studio/control').Site): SharingIndex {
  const images: Record<string, string> = {}
  const pages = sitePages(site)
  for (const locale of ['th', 'en'] as const) {
    for (const page of pages) {
      const settings = published.find(item => item.path === page.path)?.published[locale]
      const base = { ...page[locale], path: page.path }
      images[localPath(locale, page.path)] = resolvedPage(base, locale, settings).card.url
    }
    for (const document of posts) {
      const article = localize(document, locale)
      const base = articleInput(article, locale)
      images[localPath(locale, base.path)] = resolvedPage(base, locale, article.sharing).card.url
    }
  }
  return { pages, images }
}

export function resolvedPage(input: PageInput, locale: Locale, options?: Sharing) {
  const copy = displayCopy(input, options)
  const alt = imageDescription(locale, input.image.alt, copy, options)
  let url = input.image.url
  if (copy.image) {
    const version = createHash('sha256').update(JSON.stringify(['card-v1', locale, input.path, copy.image])).digest('hex').slice(0, 20)
    url = '/social-image/' + locale + '/' + version + (input.path === '/' ? '/home' : input.path)
  }
  return { ...copy, card: { url, alt } }
}
