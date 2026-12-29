import ServicesPage from '@/app/_views/ServicesPage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/services', 'en')
}

export default function Page() {
  return <ServicesPage locale="en" />
}
