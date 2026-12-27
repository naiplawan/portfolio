import BookingPage from '@/app/_views/BookingPage'
import { pageSeo } from '@/lib/seo'

export const metadata = pageSeo('/booking', 'th')

export default function Page() {
  return <BookingPage locale="th" />
}
