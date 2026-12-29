import { liveArticles } from '@/lib/journal/live'
import { renderJournalCard } from '../../render'

export const dynamic = 'force-static'
export const dynamicParams = true

export async function generateStaticParams() {
  return (await liveArticles('en')).flatMap(({ slug }) => [{ locale: 'en', slug }, { locale: 'th', slug }])
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params
  if (locale !== 'en' && locale !== 'th') return new Response(null, { status: 404 })
  const post = (await liveArticles(locale)).find(item => item.slug === slug)
  if (!post) return new Response(null, { status: 404 })
  return renderJournalCard(post, locale)
}
