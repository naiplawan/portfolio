import ServicesPage from '@/app/_views/ServicesPage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/services', 'th')
}

export default function Page() {
  return <ServicesPage locale="th" />
}
