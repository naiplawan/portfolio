import BookingPage from '@/app/_views/BookingPage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/booking', 'en')
}

export default function Page() {
  return <BookingPage locale="en" />
}
