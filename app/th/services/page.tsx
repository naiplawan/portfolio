import ServicesPage from '@/app/_views/ServicesPage'
import { pageSeo } from '@/lib/seo'

export const metadata = pageSeo('/services', 'th')

export default function Page() {
  return <ServicesPage locale="th" />
}
