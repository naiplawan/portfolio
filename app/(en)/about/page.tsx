import AboutPage from '@/app/_views/AboutPage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/about', 'en')
}

export default function Page() {
  return <AboutPage locale="en" />
}
