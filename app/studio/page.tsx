import { Studio } from '@/components/studio/Studio'
import { contentFor } from '@/lib/content'
import { SITE_URL } from '@/lib/constants'

export default function StudioPage() {
  const services = contentFor('th').services.offers.map(({ slug, title, guides }) => ({ slug, title, guides }))
  return <Studio site={SITE_URL} services={services} />
}
