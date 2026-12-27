import { Studio } from '@/components/studio/Studio'
import { SITE_URL } from '@/lib/constants'
import { publishedDocuments } from '@/lib/content/journal'

export default function StudioPage() {
  const local = process.env.NODE_ENV === 'development' && process.env.JOURNAL_STUDIO === '1'
  return <Studio published={publishedDocuments()} local={local} site={SITE_URL} />
}
