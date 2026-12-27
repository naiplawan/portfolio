import JournalPage from '@/app/_views/JournalPage'
import { pageSeo } from '@/lib/seo'

export const metadata = pageSeo('/journal', 'en')

export default function Page() {
  return <JournalPage locale="en" />
}
