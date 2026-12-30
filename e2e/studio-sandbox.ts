import { readdirSync, rmdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { test } from '@playwright/test'
import { seedDocuments } from '../lib/content/journal'
import { newOwner } from '../lib/studio/auth'
import { seedCatalog } from '../lib/studio/catalog'
import { diskStorage } from '../lib/studio/storage'

/** A different synthetic owner for each spec. No access to the developer's store. */
export function studioSandbox() {
  const directory = process.env.STUDIO_TEST_DIR!
  const setup = newOwner()
  const store = diskStorage(directory)
  const written: string[] = []
  test.beforeAll(async () => {
    await store.write('catalog', seedCatalog(seedDocuments()), null)
    written.push('catalog.json')
    await store.write('owner', setup.owner, null)
    written.push('owner.json')
  })

  test.afterAll(() => {
    if (!written.length) return
    if (process.env.STUDIO_TEST_OWNED === directory) {
      for (const file of readdirSync(directory)) {
        if (file === 'inbox.json' || file === 'traffic.json' || /^share-[a-f0-9-]{36}\.png$/.test(file)) written.push(file)
      }
    }
    for (const file of written) unlinkSync(join(directory, file))
    if (process.env.STUDIO_TEST_OWNED === directory) rmdirSync(directory)
  })
  return setup
}
