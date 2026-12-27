import { siteManifest } from '@/lib/manifest'

export const dynamic = 'force-static'

export function GET() {
  return siteManifest('th')
}
