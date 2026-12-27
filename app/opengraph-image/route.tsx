import { renderPageCard } from './render'

export const dynamic = 'force-static'

// Preserve the original share URL for the English home page.
export function GET() {
  return renderPageCard('/', 'en')
}
