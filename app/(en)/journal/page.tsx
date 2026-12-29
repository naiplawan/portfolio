import JournalPage from '@/app/_views/JournalPage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/journal', 'en')
}

export default function Page() {
  return <JournalPage locale="en" />
}
