import { snapshot } from './history'
import { randomUUID } from 'node:crypto'
import { articleSchema, articleSlug } from '@/lib/journal/model'
import { editCatalog, loadCatalog, writeCatalog, type Catalog, type SavedDraft } from './catalog'
import { Conflict, type Storage } from './storage'

function ready(value: Catalog, draft: SavedDraft) {
  const doc = value.articles.find((item) => item.slug === draft.slug)
  return (
    articleSlug.test(draft.slug) &&
    draft.entry.status === 'published' &&
    !doc?.trashed &&
    (doc?.revision ?? null) === draft.base &&
    articleSchema.safeParse(draft.entry).success
  )
}

export async function schedule(store: Storage, id: string, revision: string, at: string | null) {
  const { value, etag } = await loadCatalog(store)
  const draft = value.drafts.find((item) => item.id === id)
  if (!draft || draft.revision !== revision) throw new Conflict()
  if (
    at &&
    (Date.parse(at) <= Date.now() ||
      !ready(value, draft) ||
      value.drafts.some((d) => d.id !== id && d.slug === draft.slug && d.at))
  )
    return
  draft.at = at ?? undefined
  draft.revision = randomUUID()
  return writeCatalog(store, value, etag)
}

// Saving a new revision removes the time. A stale base never replaces a newer publication.
export async function publishDue(store: Storage, now = Date.now()) {
  const { value, etag } = await loadCatalog(store)
  let next = value
  const changed: string[] = []
  for (const draft of value.drafts) {
    if (!draft.at || Date.parse(draft.at) > now || !ready(next, draft)) continue
    next = editCatalog(next, { ...draft, action: 'publish', entry: articleSchema.parse(draft.entry) })
    changed.push(draft.slug)
  }
  if (changed.length) {
    snapshot(next)
    await writeCatalog(store, next, etag)
  }
  return changed
}
