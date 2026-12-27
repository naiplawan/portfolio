import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { articleDate, type Article } from '@/lib/content/journal'
import { localPath, type Locale } from '@/lib/i18n'
import { SectionHeading } from '@/components/ui/section-heading'

interface Props { locale: Locale; articles: Article[] }

export function Measurements({ locale, articles }: Props) {
  const measured = articles.filter(article => article.measurement && article.caption).slice(0, 3)
  if (!measured.length) return null
  const th = locale === 'th'
  return (
    <section id="measurements" data-walk="chart" className="container-premium home-block">
      <SectionHeading index="02" label={th ? 'ผลการทดสอบ' : 'Measurements'}
        title={th ? 'สิ่งที่วัดได้จากเว็บนี้' : 'What changed on this site'} />
      <ul className="grid gap-x-10 sm:grid-cols-3">
        {measured.map(({ slug, measurement, caption, title }) => (
          <li key={slug} className="border-t py-5">
            <p className="font-display text-[clamp(1.75rem,3vw,2.6rem)] font-semibold leading-tight tracking-tight text-accent">{measurement}</p>
            <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">{caption}</p>
            <Link href={localPath(locale, '/journal/' + slug)} className="ed-link mt-2 inline-flex min-h-11 items-center gap-1 text-sm">
              {th ? 'ดูวิธีวัด' : 'How I measured it'} <span className="sr-only"> — {title}</span><ArrowUpRight size={16} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function ArticleList({ locale, articles }: Props) {
  return (
    <ol className="divide-y border-y">
      {articles.map(article => (
        <li key={article.slug}>
          <Link href={localPath(locale, '/journal/' + article.slug)}
            className="group grid gap-3 py-7 sm:grid-cols-[10rem_1fr_auto] sm:gap-8 sm:py-9">
            <div className="flex flex-wrap gap-x-4 gap-y-1 self-start font-mono text-xs leading-relaxed sm:flex-col sm:pt-1">
              <time className="text-muted-foreground" dateTime={article.date}>{articleDate(article.date, locale)}</time>
              <span className="text-accent">{article.topic}</span>
            </div>
            <div>
              <h3 className="text-balance text-2xl leading-tight group-hover:text-accent sm:text-3xl">{article.title}</h3>
              <p className="mt-2 max-w-2xl text-pretty leading-relaxed text-muted-foreground">{article.summary}</p>
            </div>
            <ArrowUpRight size={20} aria-hidden className="hidden self-start sm:mt-1 sm:block" />
          </Link>
        </li>
      ))}
    </ol>
  )
}

export function JournalSection({ locale, articles }: Props) {
  const th = locale === 'th'
  return (
    <section id="journal" className="home-block container-premium" data-walk="book">
      <SectionHeading index="05" label={th ? 'บทความ' : 'Writing'} title={th ? 'บันทึกนักพัฒนา' : 'Engineering journal'} />
      <ArticleList locale={locale} articles={articles.slice(0, 3)} />
      <Link href={localPath(locale, '/journal')} className="ed-link mt-5 inline-flex min-h-11 items-center gap-2 text-sm">
        {th ? 'ดูบทความทั้งหมด' : 'All journal entries'} <ArrowRight size={16} aria-hidden />
      </Link>
    </section>
  )
}
