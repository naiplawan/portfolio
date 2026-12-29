import BookingPage from '@/app/_views/BookingPage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/booking', 'th')
}

export default function Page() {
  return <BookingPage locale="th" />
}
