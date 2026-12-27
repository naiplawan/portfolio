import AboutPage from '@/app/_views/AboutPage'
import { pageSeo } from '@/lib/seo'

export const metadata = pageSeo('/about', 'th')

export default function Page() {
  return <AboutPage locale="th" />
}
