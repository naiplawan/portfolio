import HomePage from '@/app/_views/HomePage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/', 'th')
}

export default function Page() {
  return <HomePage locale="th" />
}
