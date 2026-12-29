import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { ArticleContent } from '@/components/journal/ArticleContent'
import { Illustration } from '@/components/journal/Illustration'
import { BreadcrumbStructuredData, JsonLd } from '@/components/seo/structured-data'
import { servicesForArticle, servicePath } from '@/lib/content/services'
import { PROFESSIONAL_INFO, SITE_URL } from '@/lib/constants'
import { liveArticles } from '@/lib/journal/live'
import { localPath, type Locale } from '@/lib/i18n'
import { relatedTo } from '@/lib/journal/model'
import { articleInput, resolvedPage } from '@/lib/share-pages'
import { SCHEMA_IDS } from '@/lib/seo'
import '@/components/journal/journal.css'

export default async function ArticlePage({ slug, locale }: { slug: string; locale: Locale }) {
  const articles = await liveArticles(locale)
  const article = articles.find(item => item.slug === slug)
  if (!article) notFound()
  const meta = resolvedPage(articleInput(article, locale), locale, article.sharing)
  const related = relatedTo(article, articles)
  const th = locale === 'th'
  const path = '/journal/' + slug
  const services = servicesForArticle(article, locale)
  const parent = { name: th ? 'บันทึกนักพัฒนา' : 'Engineering journal', path: '/journal' }
  const url = SITE_URL + localPath(locale, path)
  return (
    <article className="container-premium j-article">
      <BreadcrumbStructuredData name={article.title} path={path} locale={locale} parent={parent} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': url + '#post', headline: article.title,
        description: meta.description, abstract: article.answer, datePublished: article.date, inLanguage: locale,
        ...(article.updated && { dateModified: article.updated }),
        url, mainEntityOfPage: url, image: SITE_URL + meta.card.url,
        articleSection: article.topic, keywords: article.tags,
        author: {
          '@type': 'Person', '@id': SCHEMA_IDS.person, name: PROFESSIONAL_INFO.name,
          url: SITE_URL + localPath(locale, '/about'),
        },
        publisher: { '@id': SCHEMA_IDS.person },
        hasPart: [
          { '@type': 'WebPageElement', url: url + '#answer', text: article.answer },
          ...article.sections.map((item, i) => ({ '@type': 'WebPageElement', name: item.heading, url: url + '#part-' + (i + 1) })),
        ],
        ...(article.links.length > 0 && {
          mentions: article.links.map(({ label, href }) => ({
            '@type': 'WebPage', name: label, url: new URL(localPath(locale, href), SITE_URL).href,
          })),
        }),
        ...(services.length > 0 && {
          about: services.map(service => ({ '@id': SITE_URL + servicePath(service, locale) + '#service' })),
        }),
        isPartOf: { '@id': SITE_URL + localPath(locale, '/journal') + '#blog' },
      }} />
      <ArticleContent post={article} locale={locale} />
      {services.length > 0 && <nav aria-label={th ? 'บริการที่เกี่ยวข้อง' : 'Related services'}
        className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-1 border-t border-[hsl(var(--rule))] py-5">
        <span className="section-label">{th ? 'บริการที่เกี่ยวข้อง' : 'Related services'}</span>
        {services.map(service => <Link key={service.slug} href={servicePath(service, locale)} className="ed-link inline-flex min-h-11 items-center gap-2">
          {service.title} <ArrowUpRight size={15} aria-hidden />
        </Link>)}
      </nav>}
      {related.length > 0 && <section className="j-related">
        <h2>{th ? 'บทความที่เกี่ยวข้อง' : 'Related articles'}</h2>
        <ul>{related.map(post => <li key={post.slug}>
          <Link prefetch={false} href={localPath(locale, parent.path + '/' + post.slug)}>
            <Illustration visual={post.visual} />
            <div className="j-meta"><span>{post.topic}</span>{post.minutes} {th ? 'นาที' : 'min read'}</div>
            <h3>{post.title} <ArrowUpRight size={18} /></h3>
          </Link>
        </li>)}</ul>
      </section>}
    </article>
  )
}
