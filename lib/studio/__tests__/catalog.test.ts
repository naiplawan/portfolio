// @vitest-environment node
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { seedDocuments } from '@/lib/content/journal'
import { commitEdit, editCatalog, editSchema, loadCatalog, publicDocuments, seedCatalog } from '../catalog'
import { Conflict, configuredStorage, diskStorage, StoreUnavailable, type Storage } from '../storage'
import { newEntry } from '../drafts'

const original = seedDocuments()[0]
const seed = seedCatalog([original])
const version = seed.articles[0].revision
const initial = { ...original, base: version, revision: null, id: randomUUID() }

describe('private journal catalogue', () => {
  it('saves incomplete drafts independently from public revisions and discards only the selected draft', () => {
    const current = editCatalog(seed, { ...initial, action: 'save', entry: newEntry() })
    expect(publicDocuments(current)).toEqual([original])
    expect(current.drafts[0].entry.title).toBe('')
    expect(editSchema.safeParse({ ...initial, action: 'publish', entry: newEntry() }).success).toBe(false)
    const draft = current.drafts[0]
    const result = editCatalog(current, { action: 'discard', id: draft.id, revision: draft.revision })
    expect(result).toEqual(seed)
    expect(() => editCatalog(result, { ...draft, action: 'publish', entry: original.entry })).toThrow(Conflict)
  })

  it('refuses stale drafts, stale article versions and duplicate slugs', () => {
    const first = editCatalog(seed, { ...initial, action: 'save' })
    const changed = editCatalog(first, { ...first.drafts[0], action: 'save' })
    expect(() => editCatalog(changed, { ...first.drafts[0], action: 'save' })).toThrow(Conflict)
    expect(() => editCatalog(changed, { ...initial, action: 'publish', id: randomUUID(), base: null })).toThrow(Conflict)
    const hidden = editCatalog(changed, { slug: initial.slug, action: 'hide', revision: version })
    expect(() => editCatalog(hidden, { ...changed.drafts[0], action: 'publish' })).toThrow(Conflict)
    expect(() => editCatalog(hidden, { slug: initial.slug, action: 'show', revision: version })).toThrow(Conflict)
    expect(publicDocuments(hidden)).toEqual([])
  })

  it('keeps at most three previous versions and never exposes them in page data', () => {
    let catalog = seed
    for (let i = 1; i <= 5; i++) {
      catalog = editCatalog(catalog, {
        ...initial, action: 'publish', base: catalog.articles[0].revision,
        entry: { ...initial.entry, title: 'Revision ' + i },
      })
    }
    expect(catalog.articles[0].previous.map(p => p.entry.title)).toEqual(['Revision 4', 'Revision 3', 'Revision 2'])
    expect(publicDocuments(catalog)).toEqual([{ ...original, entry: { ...original.entry, title: 'Revision 5' } }])
  })

  it('only purges from the trash, restores privately and requires explicit publication', () => {
    const slug = initial.slug
    expect(() => editCatalog(seed, { slug, revision: version, action: 'purge' })).toThrow(Conflict)
    const trash = editCatalog(seed, { slug, revision: version, action: 'trash' })
    expect(publicDocuments(trash)).toEqual([])
    const restored = editCatalog(trash, { slug, revision: trash.articles[0].revision, action: 'restore' })
    expect(publicDocuments(restored)).toEqual([])
    expect(publicDocuments(editCatalog(restored, { slug, revision: restored.articles[0].revision, action: 'show' }))).toEqual([original])
    expect(editCatalog(trash, { slug, revision: trash.articles[0].revision, action: 'purge' }).articles).toEqual([])
  })

  it('never seeds automatically when the configured database is missing or unreadable', async () => {
    const write = vi.fn()
    const database: Storage = { read: async () => null, write }
    await expect(loadCatalog(database)).rejects.toThrow(StoreUnavailable)
    database.read = async () => ({ etag: 'v1', value: { version: 2 } })
    await expect(commitEdit(database, { ...initial, action: 'save' })).rejects.toThrow()
    expect(write).not.toHaveBeenCalled()
  })

  it('refuses production credentials on preview deployments and local storage in production', () => {
    try {
      vi.stubEnv('VERCEL_ENV', 'preview')
      vi.stubEnv('BLOB_READ_WRITE_TOKEN', 'placeholder')
      vi.stubEnv('JOURNAL_STORE_DIR', '/tmp')
      expect(configuredStorage()).toBeNull()
      vi.stubEnv('VERCEL_ENV', 'production')
      vi.stubEnv('BLOB_READ_WRITE_TOKEN', '')
      expect(configuredStorage).toThrow(StoreUnavailable)
    } finally { vi.unstubAllEnvs() }
  })

  it('conditionally writes the whole record when two editors load the same revision', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'journal-disk-'))
    try {
      const storage = diskStorage(directory)
      await storage.write('catalog', seed, null)
      const original = await loadCatalog(storage)
      const changed = await commitEdit(storage, { ...initial, action: 'save' })
      await expect(storage.write('catalog', seed, original.etag)).rejects.toThrow(Conflict)
      expect((await loadCatalog(storage)).value).toEqual(changed)
    } finally { rmSync(directory, { recursive: true }) }
  })
})
