import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { ArticleContent } from '@/components/journal/ArticleContent'
import { Illustration } from '@/components/journal/Illustration'
import { BreadcrumbStructuredData, JsonLd } from '@/components/seo/structured-data'
import { SITE_URL } from '@/lib/constants'
import { liveArticles } from '@/lib/journal/live'
import { localPath, type Locale } from '@/lib/i18n'
import { relatedTo } from '@/lib/journal/model'
import { SCHEMA_IDS } from '@/lib/seo'
import '@/components/journal/journal.css'

export default async function ArticlePage({ slug, locale }: { slug: string; locale: Locale }) {
  const articles = await liveArticles(locale)
  const article = articles.find(item => item.slug === slug)
  if (!article) notFound()
  const related = relatedTo(article, articles)
  const th = locale === 'th'
  const path = '/journal/' + slug
  const parent = { name: th ? 'บันทึกนักพัฒนา' : 'Engineering journal', path: '/journal' }
  const url = SITE_URL + localPath(locale, path)
  return (
    <article className="container-premium j-article">
      <BreadcrumbStructuredData name={article.title} path={path} locale={locale} parent={parent} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': url + '#post', headline: article.title,
        description: article.summary, datePublished: article.date, inLanguage: locale,
        ...(article.updated && { dateModified: article.updated }),
        url, mainEntityOfPage: url, image: SITE_URL + '/journal-card/' + locale + '/' + slug,
        articleSection: article.topic, keywords: article.tags,
        author: { '@id': SCHEMA_IDS.person }, publisher: { '@id': SCHEMA_IDS.person },
        isPartOf: { '@id': SITE_URL + localPath(locale, '/journal') + '#blog' },
      }} />
      <ArticleContent post={article} locale={locale} />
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
