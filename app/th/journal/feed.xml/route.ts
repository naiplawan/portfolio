import { rssFeed } from '@/lib/journal/rss'

export const dynamic = 'force-static'

export function GET() {
  return rssFeed('th')
}
