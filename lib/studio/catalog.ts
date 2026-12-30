import { siteRecord, historyEntry } from './control'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { articleSchema, articleSlug, type Document } from '@/lib/journal/model'
import { cleanSharing, emptyPair, pageRecord, uploadRecord, type PageEdit, type SavedImage, type Sharing } from '@/lib/sharing'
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
  at: stamp.optional(), id: z.uuid(), slug: z.string().max(86), entry: draftEntry, base: revision.nullable(), revision, saved: stamp,
})
export const catalogSchema = z.object({
  version: z.literal(1), articles: z.array(article), drafts: z.array(draft), verification: proofSchema.optional(),
  site: siteRecord.optional(), history: z.array(historyEntry).optional(),
  pages: z.array(pageRecord).optional(),
  uploads: z.array(uploadRecord).optional(),
}).refine(data => new Set(data.articles.map(d => d.slug)).size === data.articles.length &&
  new Set(data.pages?.map(p => p.path)).size === (data.pages?.length ?? 0) &&
  new Set(data.uploads?.map(p => p.id)).size === (data.uploads?.length ?? 0) &&
  new Set(data.drafts.map(d => d.id)).size === data.drafts.length)

export type Catalog = z.infer<typeof catalogSchema>
export type RecordItem = Catalog['articles'][number]
export type SavedDraft = Catalog['drafts'][number]

const edit = draft.omit({ saved: true, at: true }).extend({ revision: revision.nullable() })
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

// References in drafts and history also keep an image alive, so restoring a version is safe.
export function usedImages(catalog: Catalog) {
  const used = new Set<string>()
  function add(value?: Sharing) {
    if (value?.image?.kind === 'upload') used.add(value.image.id)
  }
  function addEntry(entry: Document['entry']) {
    add(entry.sharing)
    add(entry.th.sharing)
  }
  for (const page of catalog.pages ?? []) {
    add(page.published.th)
    add(page.published.en)
    add(page.draft?.th)
    add(page.draft?.en)
  }
  for (const item of catalog.articles) {
    addEntry(item.entry)
    for (const version of item.previous) addEntry(version.entry)
  }
  for (const draft of catalog.drafts) addEntry(draft.entry)
  for (const site of [catalog.site?.draft, catalog.site?.published, catalog.site?.previous]) {
    if (site) for (const item of [...site.projects, ...site.settings.showcases]) if (item.photo) used.add(item.photo)
  }
  return used
}

export class ImageInUse extends Error {}
export class MissingImage extends Error {}

export async function writeCatalog(store: Storage, catalog: Catalog, etag: string) {
  const next = catalogSchema.parse(catalog)
  const available = new Set(next.uploads?.map(item => item.id))
  for (const id of usedImages(next)) if (!available.has(id)) throw new MissingImage()
  if (Buffer.byteLength(JSON.stringify(next)) > 3_800_000 ||
      Buffer.byteLength(JSON.stringify([publicDocuments(next), publicPages(next)])) > 1_800_000) throw new LimitExceeded()
  await store.write('catalog', next, etag)
  return next
}

export function publicPages(catalog: Catalog) {
  return (catalog.pages ?? []).map(({ path, published }) => ({ path, published }))
}

export async function editPage(store: Storage, edit: PageEdit) {
  const { value, etag } = await loadCatalog(store)
  const old = value.pages?.find(page => page.path === edit.path)
  assertCurrent((old?.revision ?? null) === edit.revision)
  if (edit.action === 'discardPage') assertCurrent(old?.draft)
  const pair = { en: cleanSharing(edit.value.en), th: cleanSharing(edit.value.th) }
  const record = {
    path: edit.path, revision: randomUUID(), changed: new Date().toISOString(),
    published: edit.action === 'publishPage' ? pair : old?.published ?? emptyPair(),
    ...(edit.action === 'savePage' && { draft: pair }),
  }
  // Keep an empty record on reset to protect against stale editors.
  const pages = [record, ...(value.pages ?? []).filter(page => page.path !== edit.path)]
  const data = { ...value, pages }
  if (edit.action === 'publishPage') (await import('./history')).snapshot(data)
  const next = await writeCatalog(store, data, etag)
  return next.pages![0]
}

export async function registerImage(store: Storage, item: SavedImage) {
  const { value, etag } = await loadCatalog(store)
  await writeCatalog(store, { ...value, uploads: [item, ...value.uploads ?? []] }, etag)
}

export async function unregisterImage(store: Storage, id: string) {
  const { value, etag } = await loadCatalog(store)
  assertCurrent(value.uploads?.some(item => item.id === id))
  if (usedImages(value).has(id)) throw new ImageInUse()
  await writeCatalog(store, { ...value, uploads: value.uploads?.filter(item => item.id !== id) }, etag)
}

export async function updateVerification(store: Storage, proofs: Omit<Verification, 'revision'>, revision: string | null) {
  const { value, etag } = await loadCatalog(store)
  assertCurrent((value.verification?.revision ?? null) === revision)
  const verification = proofSchema.parse({ ...proofs, revision: randomUUID() })
  await writeCatalog(store, { ...value, verification }, etag)
  return verification
}

export async function commitEdit(store: Storage, edit: Edit) {
  const { value, etag } = await loadCatalog(store)
  const next = editCatalog(value, edit)
  const visibleRevision = (data: Catalog, slug: string) => data.articles.find(post =>
    post.slug === slug && !post.trashed && post.entry.status === 'published')?.revision
  const publicChange = edit.action !== 'save' && edit.action !== 'discard' &&
    visibleRevision(value, edit.slug) !== visibleRevision(next, edit.slug) ? edit.slug : null
  if (publicChange) (await import('./history')).snapshot(next)
  return { catalog: await writeCatalog(store, next, etag), publicChange }
}
