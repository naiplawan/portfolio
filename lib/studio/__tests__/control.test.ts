// @vitest-environment node
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { seedDocuments } from '@/lib/content/journal'
import { getProjectStories } from '@/lib/data/featured-projects'
import { siteInput } from '@/lib/share-pages'
import { commitEdit, loadCatalog, seedCatalog } from '../catalog'
import { snapshot } from '../history'
import { defaults, saveSite, validRoutes } from '../site'
import { publishDue, schedule } from '../schedule'
import { inbox, intake, manage } from '../inbox'
import { Conflict, diskStorage, LimitExceeded } from '../storage'

const folders: string[] = []
async function setup() {
  const path = mkdtempSync(join(tmpdir(), 'center-'))
  folders.push(path)
  const store = diskStorage(path)
  await store.write('catalog', seedCatalog(seedDocuments()), null)
  return store
}
afterEach(() => {
  for (const path of folders.splice(0)) rmSync(path, { recursive: true, force: true })
})

describe('Studio site data', () => {
  it('keeps changes private until publishing and keeps public routes stable', async () => {
    const store = await setup()
    const site = defaults()
    site.projects[0].th.description = 'ตัวอย่างผลงานฉบับแก้ไข'
    const draft = await saveSite(store, null, site, false)
    expect(draft.site?.published).toEqual(defaults())
    await expect(saveSite(store, null, site, true)).rejects.toThrow(Conflict)
    const live = await saveSite(store, draft.site!.revision, site, true)
    expect(live.site?.draft).toBeUndefined()
    expect(live.site?.previous).toEqual(defaults())
    const project = getProjectStories('th', live.site?.published)[0]
    expect(project.description).toBe(site.projects[0].th.description)
    expect(siteInput('/projects/' + project.slug, 'th', site)?.description).toEqual(project.description)
    expect(validRoutes(site)).toBe(true)
    site.th.services.offers[0].slug = 'broken'
    expect(validRoutes(site)).toBe(false)
    snapshot(live)
    const count = live.history!.length
    expect(count).toBeGreaterThan(10)
    snapshot(live)
    expect(live.history).toHaveLength(count)
  })

  it('releases only the approved revision, exactly once, after the deadline', async () => {
    const store = await setup()
    const post = seedDocuments().find((d) => d.entry.status === 'published')!
    const id = randomUUID()
    const data = { action: 'save' as const, id, slug: 'approved-story', entry: post.entry, revision: null, base: null }
    const draft = (await commitEdit(store, data)).catalog.drafts[0]
    const time = Date.now() + 86400000
    const at = new Date(time).toISOString()
    const planned = await schedule(store, id, draft.revision, at)
    expect(await publishDue(store, time - 1)).toEqual([])
    await expect(schedule(store, id, draft.revision, null)).rejects.toThrow(Conflict)
    const edited = (await commitEdit(store, { ...data, revision: planned!.drafts[0].revision })).catalog.drafts[0]
    expect(edited.at).toBeUndefined()
    expect(await publishDue(store, time)).toEqual([])
    await schedule(store, id, edited.revision, at)
    expect(await publishDue(store, time)).toEqual([data.slug])
    expect(await publishDue(store, time + 1)).toEqual([])
    expect((await loadCatalog(store)).value.drafts).toHaveLength(0)
  })

  it('calculates prices on the server, keeps leads separate and prevents conflicting confirmations', async () => {
    const store = await setup()
    const settings = defaults().settings
    const time = new Date(Date.now() + 86400000).toISOString()
    settings.slots = [{ time, minutes: 60 }]
    settings.prices = [{ th: 'เว็บ', en: 'Web', baht: 12000 }]
    const data = {
      name: 'Test',
      email: 'test@example.org',
      message: 'A short inquiry',
      consent: true as const,
      slot: time,
      services: [0, 0],
      website: '' as const,
    }
    await expect(intake(store, data, settings)).rejects.toThrow(LimitExceeded)
    settings.requests = true
    await intake(store, data, settings)
    await expect(intake(store, data, settings)).rejects.toThrow(LimitExceeded)
    await intake(store, { ...data, email: 'two@example.org' }, settings)
    expect(JSON.stringify(await loadCatalog(store))).not.toContain('test@example.org')
    const [first, second] = (await inbox(store)).leads
    expect(first.amount).toEqual(12000)
    const book = { ...first, action: 'lead' as const, status: 'booked' as const }
    await manage(store, book)
    await expect(manage(store, book)).rejects.toThrow(Conflict)
    await expect(manage(store, { ...book, id: second.id, revision: second.revision })).rejects.toThrow(Conflict)
    expect(await manage(store, { ...book, id: second.id, revision: second.revision, status: 'delete' })).toHaveLength(1)
  })
})
