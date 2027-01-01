import { cookies } from 'next/headers'
import { Studio } from '@/components/studio/Studio'
import { contentFor } from '@/lib/content'
import { SITE_URL } from '@/lib/constants'
import { sessionCookie } from '@/lib/studio/http'

export default async function StudioPage() {
  const services = contentFor('th').services.offers.map(({ slug, title, guides }) => ({ slug, title, guides }))
  // Choose only the loading artwork here. The session API still validates every visit.
  const showCover = !(await cookies()).has(sessionCookie(process.env.VERCEL_ENV === 'production'))
  return <Studio site={SITE_URL} services={services} showCover={showCover} />
}
