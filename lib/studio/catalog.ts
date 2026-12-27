import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { articleSchema, articleSlug, type Document } from '@/lib/journal/model'
import { proofSchema, type Verification } from './verification'
import { draftEntry } from './drafts'
import { Conflict, LimitExceeded, readChecked, type Storage } from './storage'

const slug = z.string().max(86).regex(articleSlug)
const revision = z.uuid()
const stamp = z.iso.datetime()
const article = z.object({
  slug, entry: articleSchema, revision, changed: stamp, trashed: stamp.nullable(),
  previous: z.array(z.object({ entry: articleSchema, changed: stamp })).max(3),
})
const draft = z.object({
  id: z.uuid(), slug: z.string().max(86), entry: draftEntry, base: revision.nullable(), revision, saved: stamp,
})
export const catalogSchema = z.object({
  version: z.literal(1), articles: z.array(article), drafts: z.array(draft), verification: proofSchema.optional(),
}).refine(data => new Set(data.articles.map(d => d.slug)).size === data.articles.length &&
  new Set(data.drafts.map(d => d.id)).size === data.drafts.length)

export type Catalog = z.infer<typeof catalogSchema>
export type RecordItem = Catalog['articles'][number]
export type SavedDraft = Catalog['drafts'][number]

const edit = draft.omit({ saved: true }).extend({ revision: revision.nullable() })
export const editSchema = z.discriminatedUnion('action', [
  edit.extend({ action: z.literal('save') }),
  edit.extend({ action: z.literal('publish'), slug, entry: articleSchema }),
  z.object({ action: z.literal('discard'), id: z.uuid(), revision }),
  z.object({ action: z.enum(['hide', 'show', 'trash', 'restore', 'purge']), slug, revision }),
])
export type Edit = z.infer<typeof editSchema>

export function seedCatalog(files: Document[]): Catalog {
  return catalogSchema.parse({
    version: 1, drafts: [], articles: files.map(({ slug, entry }) => ({
      slug, entry, revision: randomUUID(), changed: new Date(entry.updated || entry.date).toISOString(),
      trashed: null, previous: [],
    })),
  })
}

export function publicDocuments(catalog: Catalog): Document[] {
  return catalog.articles
    .filter(post => !post.trashed && post.entry.status === 'published')
    .map(({ slug, entry }) => ({ slug, entry }))
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || a.slug.localeCompare(b.slug))
}

function assertCurrent(condition: unknown): asserts condition {
  if (!condition) throw new Conflict()
}

/** Protect both the public version and the draft. A draft never replaces the live article implicitly. */
export function editCatalog(current: Catalog, edit: Edit): Catalog {
  const next = { ...current, articles: [...current.articles], drafts: [...current.drafts] }
  const now = new Date().toISOString()
  const rev = randomUUID()
  if ('id' in edit) {
    const stored = current.drafts.find(d => d.id === edit.id)
    assertCurrent((stored?.revision ?? null) === edit.revision)
    next.drafts = current.drafts.filter(d => d.id !== edit.id)
    if (edit.action === 'discard') return next
    if (stored) assertCurrent(stored.base === edit.base && (!edit.base || stored.slug === edit.slug))
    if (edit.action === 'save') {
      next.drafts.unshift({
        id: edit.id, slug: edit.slug, entry: edit.entry, base: edit.base, revision: rev, saved: now,
      })
      return next
    }
    const old = current.articles.find(d => d.slug === edit.slug)
    assertCurrent(!old?.trashed && (old?.revision ?? null) === edit.base)
    assertCurrent(old || edit.entry.status === 'published')
    const previous = old ? [{ entry: old.entry, changed: old.changed }, ...old.previous].slice(0, 3) : []
    next.articles = current.articles.filter(d => d.slug !== edit.slug)
    next.articles.unshift({
      slug: edit.slug, entry: edit.entry, revision: rev, changed: now, trashed: null, previous,
    })
    return next
  }

  const index = current.articles.findIndex(d => d.slug === edit.slug)
  const old = current.articles[index]
  assertCurrent(old && old.revision === edit.revision)
  const fromTrash = edit.action === 'restore' || edit.action === 'purge'
  assertCurrent(Boolean(old.trashed) === fromTrash)
  if (edit.action === 'purge') {
    next.articles.splice(index, 1)
  } else {
    const published = edit.action === 'show'
    if (published || edit.action === 'hide') assertCurrent(published !== (old.entry.status === 'published'))
    next.articles[index] = {
      ...old, revision: rev, changed: now, trashed: edit.action === 'trash' ? now : null,
      entry: { ...old.entry, status: published ? 'published' : 'draft' },
    }
  }
  return next
}

export async function loadCatalog(store: Storage) {
  return readChecked(store, 'catalog', catalogSchema)
}

export async function updateVerification(store: Storage, proofs: Omit<Verification, 'revision'>, revision: string | null) {
  const { value, etag } = await loadCatalog(store)
  assertCurrent((value.verification?.revision ?? null) === revision)
  const verification = proofSchema.parse({ ...proofs, revision: randomUUID() })
  await store.write('catalog', { ...value, verification }, etag)
  return verification
}

export async function commitEdit(store: Storage, edit: Edit) {
  const { value, etag } = await loadCatalog(store)
  const next = catalogSchema.parse(editCatalog(value, edit))
  if (Buffer.byteLength(JSON.stringify(next)) > 3_800_000 ||
      Buffer.byteLength(JSON.stringify(publicDocuments(next))) > 1_800_000) throw new LimitExceeded()
  const visibleRevision = (data: Catalog, slug: string) => data.articles.find(post =>
    post.slug === slug && !post.trashed && post.entry.status === 'published')?.revision
  const publicChange = edit.action !== 'save' && edit.action !== 'discard' &&
    visibleRevision(value, edit.slug) !== visibleRevision(next, edit.slug) ? edit.slug : null
  await store.write('catalog', next, etag)
  return { catalog: next, publicChange }
}
