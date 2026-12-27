import { Rss } from 'lucide-react'
import { BreadcrumbStructuredData, JsonLd } from '@/components/seo/structured-data'
import { JournalIndex } from '@/components/journal/JournalIndex'
import { SITE_URL } from '@/lib/constants'
import { liveArticles } from '@/lib/journal/live'
import { summarize } from '@/lib/journal/model'
import { localPath, type LocalizedProps } from '@/lib/i18n'
import { SCHEMA_IDS } from '@/lib/seo'
import '@/components/journal/journal.css'

export default async function JournalPage({ locale }: LocalizedProps) {
  const th = locale === 'th'
  const title = th ? 'บันทึกนักพัฒนา' : 'Engineering journal'
  const path = localPath(locale, '/journal')
  const articles = (await liveArticles(locale)).map(summarize)
  return (
    <div className="container-premium j-index">
      <BreadcrumbStructuredData locale={locale} path="/journal" name={title} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Blog', '@id': SITE_URL + path + '#blog',
        name: title, url: SITE_URL + path, inLanguage: locale, author: { '@id': SCHEMA_IDS.person },
        isPartOf: { '@id': SCHEMA_IDS.website },
        publisher: { '@id': SCHEMA_IDS.person },
        blogPost: articles.map(post => ({
          '@type': 'BlogPosting', '@id': SITE_URL + path + '/' + post.slug + '#post',
          url: SITE_URL + path + '/' + post.slug, headline: post.title, datePublished: post.date,
          author: { '@id': SCHEMA_IDS.person }, inLanguage: locale,
        })),
      }} />
      <header className="j-header">
        <div>
          <span className="j-eyebrow">~/journal</span>
          <h1>{title}<span aria-hidden>.</span></h1>
          <p>{th ? 'โค้ดที่ใช้จริง บทเรียนจากงาน และแนวทางทำเว็บสำหรับธุรกิจ' :
            'Working code, field notes and decisions behind business websites.'}</p>
        </div>
        <div className="j-shortcuts">
          <a className="j-rss" href={path + '/feed.xml'}><Rss size={16} /> RSS</a>
        </div>
      </header>
      <JournalIndex articles={articles} locale={locale} />
    </div>
  )
}
