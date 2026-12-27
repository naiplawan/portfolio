import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { BreadcrumbStructuredData, JsonLd } from '@/components/seo/structured-data'
import { PROFESSIONAL_INFO, SITE_URL } from '@/lib/constants'
import { articleDate, getArticles } from '@/lib/content/journal'
import { localPath, type Locale } from '@/lib/i18n'
import { SCHEMA_IDS } from '@/lib/seo'

export default function ArticlePage({ slug, locale }: { slug: string; locale: Locale }) {
  const articles = getArticles(locale)
  const index = articles.findIndex(item => item.slug === slug)
  const article = articles[index]
  if (!article) notFound()
  const th = locale === 'th'
  const next = articles[(index + 1) % articles.length]
  const path = '/journal/' + slug
  const parent = { name: th ? 'บันทึกนักพัฒนา' : 'Engineering journal', path: '/journal' }
  return (
    <article className="container-premium pb-20 pt-8 sm:pt-14">
      <BreadcrumbStructuredData name={article.title} path={path} locale={locale} parent={parent} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BlogPosting', headline: article.title,
        description: article.summary, datePublished: article.date, inLanguage: locale,
        mainEntityOfPage: SITE_URL + localPath(locale, path),
        author: { '@id': SCHEMA_IDS.person }, isPartOf: { '@id': SCHEMA_IDS.website },
      }} />
      <div className="mx-auto max-w-[46rem]">
        <Link href={localPath(locale, parent.path)} className="ed-link inline-flex min-h-11 items-center gap-2 text-sm">
          <ArrowLeft size={16} aria-hidden /> {parent.name}
        </Link>
        <header className="mb-10 mt-5 border-t border-foreground pt-4">
          <p className="font-mono text-sm text-accent">{article.topic}</p>
          <h1 className="my-5 text-balance text-[clamp(2.25rem,5.5vw,4rem)] leading-[1.06]">{article.title}</h1>
          <p className="text-pretty text-xl leading-relaxed text-muted-foreground">{article.summary}</p>
          <p className="mt-5 font-mono text-xs text-muted-foreground">
            {PROFESSIONAL_INFO.name} · <time dateTime={article.date}>{articleDate(article.date, locale)}</time>
          </p>
        </header>
        {article.measurement && article.caption && (
          <figure className="mb-10 border-y py-6">
            <p className="font-display text-4xl font-semibold tracking-tight text-accent">{article.measurement}</p>
            <figcaption className="mt-2 text-pretty text-sm text-muted-foreground">{article.caption}</figcaption>
          </figure>
        )}
        {article.sections.map(({ heading, body }) => (
          <section className="mt-10" key={heading}>
            <h2 className="mb-4 text-balance text-3xl leading-tight">{heading}</h2>
            {body.split(/\n\s*\n/).map((paragraph, i) => (
              <p className="mb-5 break-words text-pretty text-lg leading-[1.8]" key={i}>{paragraph}</p>
            ))}
          </section>
        ))}
        {articles.length > 1 && (
          <Link className="group mt-12 flex items-center justify-between gap-6 border-t border-foreground pt-6"
            href={localPath(locale, '/journal/' + next.slug)}>
            <div>
              <p className="font-mono text-xs text-muted-foreground">{th ? 'อ่านต่อ' : 'Next entry'}</p>
              <p className="mt-2 font-display text-xl font-semibold group-hover:text-accent">{next.title}</p>
            </div>
            <ArrowRight className="shrink-0" aria-hidden />
          </Link>
        )}
      </div>
    </article>
  )
}
