import HomePage from '@/app/_views/HomePage'
import { publicVerification } from '@/lib/journal/live'
import { homeMetadata } from '@/lib/seo'

export async function generateMetadata() {
  return homeMetadata('en', await publicVerification())
}

export default function Page() {
  return <HomePage locale="en" />
}
