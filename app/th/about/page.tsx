import AboutPage from '@/app/_views/AboutPage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/about', 'th')
}

export default function Page() {
  return <AboutPage locale="th" />
}
