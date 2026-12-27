import JournalPage from '@/app/_views/JournalPage'
import { pageSeo } from '@/lib/seo'

export const metadata = pageSeo('/journal', 'th')

export default function Page() {
  return <JournalPage locale="th" />
}
