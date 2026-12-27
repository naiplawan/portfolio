import { SITE_URL } from '@/lib/constants'
import { liveArticles } from '@/lib/journal/live'
import { serviceParams } from '@/lib/content/services'
import { readProjects } from '@/lib/content/projects'
import { SEO_PAGE_PATHS } from '@/lib/content/schemas'
import { localPath } from '@/lib/i18n'

export async function GET() {
  const articles = await liveArticles('en')
  const modified = new Map(articles.map(a => ['/journal/' + a.slug, a.updated || a.date]))
  const dates = [...modified.values()].sort()
  if (dates.length) modified.set('/journal', dates[dates.length - 1])
  const paths = [
    '/', ...SEO_PAGE_PATHS,
    ...serviceParams().map(({ slug }) => '/services/' + slug),
    ...readProjects().map(project => '/projects/' + project.slug),
    ...articles.map(article => '/journal/' + article.slug),
  ]
  const urls = paths.flatMap(path => {
    const en = SITE_URL + path
    const th = SITE_URL + localPath('th', path)
    return [en, th].map(url => `  <url>
    <loc>${url}</loc>${modified.has(path) ? `\n    <lastmod>${modified.get(path)}</lastmod>` : ''}
    <xhtml:link rel="alternate" hreflang="en" href="${en}" />
    <xhtml:link rel="alternate" hreflang="th" href="${th}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${en}" />
  </url>`)
  })
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
