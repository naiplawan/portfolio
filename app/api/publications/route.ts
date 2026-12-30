import { after } from 'next/server'
import { notifyArticleChange } from '@/lib/indexnow'
import { refreshJournal } from '@/lib/journal/live'
import { publishDue } from '@/lib/studio/schedule'
import { configuredStorage } from '@/lib/studio/storage'

// A clock tick can only release previously approved revisions after their server-side deadline.
// No caller-supplied date, draft, slug or publication decision is accepted.
export async function POST() {
  const store = configuredStorage()
  if (!store) return new Response(null, { status: 404 })
  const changed = await publishDue(store)
  for (const slug of changed) refreshJournal(slug)
  if (changed.length && process.env.VERCEL_ENV === 'production') {
    after(async () => {
      for (const slug of changed) await notifyArticleChange(slug)
    })
  }
  return new Response(null, { status: 204 })
}
