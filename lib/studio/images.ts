import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { registerImage } from './catalog'
import { Conflict, LimitExceeded, StoreUnavailable, type Storage } from './storage'

export const uploadLimit = 3_300_000
export class InvalidImage extends Error {}

// The browser submits only the selected crop. Verify it independently and strip metadata.
export async function normalizeImage(input: Buffer) {
  if (input.length > uploadLimit) throw new LimitExceeded()
  if (input.length < 33 || input.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
      input.readUInt32BE(16) !== 1200 || input.readUInt32BE(20) !== 630) throw new InvalidImage()
  try {
    const decoded = sharp(input, { limitInputPixels: 1200 * 630, failOn: 'warning' })
    const info = await decoded.metadata()
    if (info.format !== 'png' || info.width !== 1200 || info.height !== 630 || (info.pages ?? 1) !== 1) throw new InvalidImage()
    return await decoded.flatten({ background: '#faf9f6' }).toColourspace('srgb').png().toBuffer()
  } catch { throw new InvalidImage() }
}

export async function saveImage(store: Storage, input: Buffer) {
  const images = store.images
  if (!images) throw new StoreUnavailable()
  const png = await normalizeImage(input)
  const item = { id: randomUUID(), added: new Date().toISOString() }
  await images.put(item.id, png)
  try {
    // An in-flight article autosave may have just won the conditional write.
    try { await registerImage(store, item) }
    catch (error) {
      if (!(error instanceof Conflict)) throw error
      await registerImage(store, item)
    }
    return item
  } catch (error) {
    // In an ambiguous network failure, never delete a file that may already be registered.
    if (error instanceof Conflict || error instanceof LimitExceeded) await images.remove(item.id)
    throw error
  }
}
