import { z } from 'zod'
import { localPath } from '@/lib/i18n'
import { sitePages } from '@/lib/share-pages'
import { liveArticles, liveSite } from '@/lib/journal/live'
import { Conflict, type Storage } from './storage'

const source = z.enum(['ai', 'direct', 'internal', 'search', 'other'])
export const visit = z.object({ path: z.string().max(130), source })
const rows = z.array(visit.extend({ day: z.iso.date(), count: z.int().positive() }))
export type Counts = z.infer<typeof rows>
export async function traffic(store: Storage) {
  const blob = await store.read('traffic')
  const cutoff = new Date(Date.now() - 89 * 86400000).toISOString().slice(0, 10)
  return { data: rows.parse(blob?.value ?? []).filter((r) => r.day >= cutoff), etag: blob?.etag ?? null }
}

export async function recordVisit(store: Storage, item: z.infer<typeof visit>) {
  const site = await liveSite()
  if (!site?.settings.stats) return
  const articles = await liveArticles('en')
  const paths = [...sitePages(site).map((p) => p.path), ...articles.map((a) => '/journal/' + a.slug)]
  if (!paths.some((path) => item.path === path || item.path === localPath('th', path))) return
  const day = new Date().toISOString().slice(0, 10)
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, etag } = await traffic(store)
    const row = data.find((r) => r.day === day && r.path === item.path && r.source === item.source)
    if (row) row.count++
    else data.unshift({ ...item, day, count: 1 })
    try {
      await store.write('traffic', data.slice(0, 26000), etag)
      return
    } catch (e) {
      if (!(e instanceof Conflict)) throw e
    }
  }
}
