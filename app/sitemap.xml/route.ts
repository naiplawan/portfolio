import { SITE_URL } from '@/lib/constants'
import { getArticles } from '@/lib/content/journal'
import { readProjects } from '@/lib/content/projects'
import { SEO_PAGE_PATHS } from '@/lib/content/schemas'
import { localPath } from '@/lib/i18n'

export function GET() {
  const paths = [
    '/', ...SEO_PAGE_PATHS,
    ...readProjects().map(project => '/projects/' + project.slug),
    ...getArticles('en').map(article => '/journal/' + article.slug),
  ]
  const urls = paths.flatMap(path => {
    const en = SITE_URL + path
    const th = SITE_URL + localPath('th', path)
    return [en, th].map(url => `  <url>
    <loc>${url}</loc>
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
