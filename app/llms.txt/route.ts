import { searchProfile } from '@/lib/search-profile'

export const revalidate = 3600

export function GET() {
  return searchProfile('en')
}
