import HomePage from '@/app/_views/HomePage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/', 'en')
}

export default function Page() {
  return <HomePage locale="en" />
}
