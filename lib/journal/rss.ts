import { PROFESSIONAL_INFO, SITE_URL } from '@/lib/constants'
import { liveArticles } from '@/lib/journal/live'
import { localPath, type Locale } from '@/lib/i18n'

const xml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&apos;')

export async function rssFeed(locale: Locale) {
  const journal = SITE_URL + localPath(locale, '/journal')
  const articles = await liveArticles(locale)
  const title = PROFESSIONAL_INFO.name + (locale === 'th' ? ' — บันทึกนักพัฒนา' : ' — Engineering journal')
  const items = articles.map(post => {
    const link = xml(journal + '/' + post.slug)
    return `  <item>
    <title>${xml(post.title)}</title>
    <link>${link}</link>
    <guid isPermaLink="true">${link}</guid>
    <pubDate>${new Date(post.date).toUTCString()}</pubDate>
    <description>${xml(post.answer)}</description>
    ${post.tags.map(tag => '<category>' + xml(tag) + '</category>').join('\n    ')}
  </item>`
  })
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${xml(title)}</title>
  <link>${xml(journal)}</link>
  <atom:link href="${xml(journal)}/feed.xml" rel="self" type="application/rss+xml" />
  <description>${xml(title)}</description>
  <language>${locale}</language>
${items.join('\n')}
</channel>
</rss>`, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  })
}
