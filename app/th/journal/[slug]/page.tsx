import ArticlePage from '@/app/_views/ArticlePage'
import { articleMetadata, articleParams } from '@/lib/route-metadata'

type Props = { params: Promise<{ slug: string }> }

export const generateStaticParams = articleParams

export async function generateMetadata({ params }: Props) {
  return articleMetadata((await params).slug, 'th')
}

export default async function Page({ params }: Props) {
  return <ArticlePage slug={(await params).slug} locale="th" />
}
