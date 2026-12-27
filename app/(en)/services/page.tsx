import ServicesPage from '@/app/_views/ServicesPage'
import { pageSeo } from '@/lib/seo'

export const metadata = pageSeo('/services', 'en')

export default function Page() {
  return <ServicesPage locale="en" />
}
