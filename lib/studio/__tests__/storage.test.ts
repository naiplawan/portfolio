import { beforeEach, expect, it, vi } from 'vitest'
import { head, put } from '@vercel/blob'
import { Conflict, privateStorage } from '../storage'

vi.mock('@vercel/blob', () => ({
  head: vi.fn(), put: vi.fn(), BlobPreconditionFailedError: class extends Error {},
}))

const store = privateStorage('test')
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(head).mockResolvedValue({ etag: '"v1"' } as Awaited<ReturnType<typeof head>>)
})

it('guards writes after a compressed catalog read', async () => {
  await store.write('catalog', {}, 'W/"v1"')
  expect(put).toHaveBeenCalledWith('journal/v1/catalog.json', '{}', expect.objectContaining({ ifMatch: '"v1"' }))
})

it('rejects a changed catalog before writing', async () => {
  await expect(store.write('catalog', {}, 'W/"older"')).rejects.toThrow(Conflict)
  expect(put).not.toHaveBeenCalled()
})

it('uses strong tags directly', async () => {
  await store.write('catalog', {}, '"v1"')
  expect(head).not.toHaveBeenCalled()
  expect(put).toHaveBeenCalledWith('journal/v1/catalog.json', '{}', expect.objectContaining({ ifMatch: '"v1"' }))
})
