import { liveSite } from '@/lib/journal/live'
import { renderDesignCard } from '@/app/opengraph-image/render'
import type { Locale } from '@/lib/i18n'
import { liveArticles, liveSettings } from '@/lib/journal/live'
import { articleSlug } from '@/lib/journal/options'
import { articleInput, resolvedPage, siteInput } from '@/lib/share-pages'
import { pagePathSchema } from '@/lib/sharing'
import { configuredStorage } from '@/lib/studio/storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function published(path: string, locale: Locale) {
  if (path.startsWith('/journal/')) {
    const slug = path.slice('/journal/'.length)
    if (!articleSlug.test(slug) || slug.length > 86) return
    const post = (await liveArticles(locale)).find(item => item.slug === slug)
    if (post?.sharing?.image) return resolvedPage(articleInput(post, locale), locale, post.sharing)
  } else if (pagePathSchema.safeParse(path).success) {
    const settings = await liveSettings(path, locale)
    const input = settings?.image && siteInput(path, locale, await liveSite())
    if (input) return resolvedPage(input, locale, settings)
  }
  return undefined
}

type Props = { params: Promise<{ locale: string; version: string; target: string[] }> }

// A public URL is valid only while its exact image is selected on a published page.
// The route never accepts a private file identifier, an arbitrary URL or a rendering prompt.
export async function GET(_request: Request, { params }: Props) {
  const { locale, version, target } = await params
  const missing = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  if ((locale !== 'en' && locale !== 'th') || !/^[\da-f]{20}$/.test(version) ||
    target.length > 2 || target.some(part => !articleSlug.test(part))) return missing()
  const tail = target.join('/')
  const active = await published(tail === 'home' ? '/' : '/' + tail, locale)
  if (!active?.image || active.card.url !== '/social-image/' + locale + '/' + version + '/' + tail) return missing()
  const image = active.image
  const data = image.kind === 'design'
    ? await (await renderDesignCard(image, locale)).arrayBuffer()
    : await configuredStorage()?.images?.read(image.id)
  if (!data) return missing()
  return new Response(new Uint8Array(data), { headers: {
    'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=0, must-revalidate',
  } })
}
