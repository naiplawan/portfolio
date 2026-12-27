import { SEO_PAGE_PATHS } from '@/lib/content/schemas'
import { mainCardParams } from '@/lib/share-images'
import { renderPageCard } from '../../render'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = mainCardParams

type Props = { params: Promise<{ locale: string; section: string }> }

export async function GET(_request: Request, { params }: Props) {
  const { locale, section } = await params
  if (locale === 'th' && section === 'home') return renderPageCard('/', locale)
  const path = SEO_PAGE_PATHS.find(path => path === '/' + section)
  if (!path || (locale !== 'en' && locale !== 'th')) return new Response(null, { status: 404 })
  return renderPageCard(path, locale)
}
