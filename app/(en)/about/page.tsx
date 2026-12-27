import AboutPage from '@/app/_views/AboutPage'
import { pageSeo } from '@/lib/seo'

export const metadata = pageSeo('/about', 'en')

export default function Page() {
  return <AboutPage locale="en" />
}
