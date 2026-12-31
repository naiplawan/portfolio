import { createHash, randomUUID } from 'node:crypto'
import { closeSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { BlobPreconditionFailedError, del, get, head, put } from '@vercel/blob'
import { z, type ZodType } from 'zod'

export type FileName = 'owner' | 'catalog' | 'inbox' | 'traffic' | 'google'
export type Snapshot<T> = { value: T; etag: string }
export interface Storage {
  read(file: FileName): Promise<Snapshot<unknown> | null>
  write(file: FileName, value: unknown, previous: string | null): Promise<void>
  images?: {
    read(id: string): Promise<Uint8Array | null>
    put(id: string, png: Uint8Array): Promise<void>
    remove(id: string): Promise<void>
  }
}

const imageFile = (id: string) => 'share-' + z.uuid().parse(id) + '.png'

export class Conflict extends Error {}
export class StoreUnavailable extends Error {}
export class LimitExceeded extends Error {}

export async function readChecked<T>(store: Storage, file: FileName, schema: ZodType<T>): Promise<Snapshot<T>> {
  const row = await store.read(file)
  // A misconfigured connection must never republish old or hidden articles.
  if (!row) throw new StoreUnavailable()
  return { value: schema.parse(row.value), etag: row.etag }
}

export function privateStorage(token: string): Storage {
  const path = (file: FileName) => 'journal/v1/' + file + '.json'
  const picture = (id: string) => 'journal/v1/images/' + imageFile(id)
  return {
    images: {
      async read(id) {
        const result = await get(picture(id), { access: 'private', useCache: false, token })
        return result?.stream ? new Uint8Array(await new Response(result.stream).arrayBuffer()) : null
      },
      async put(id, png) {
        await put(picture(id), Buffer.from(png), {
          token, access: 'private', contentType: 'image/png', addRandomSuffix: false, allowOverwrite: false,
        })
      },
      async remove(id) { await del(picture(id), { token }) },
    },
    async read(file) {
      const result = await get(path(file), { access: 'private', useCache: false, token })
      if (!result) return null
      if (!result.stream || !result.blob.etag) throw new StoreUnavailable()
      return { value: await new Response(result.stream).json(), etag: result.blob.etag }
    },
    async write(file, value, previous) {
      try {
        // Compressed reads can return a weak ETag. Only use the storage
        // ETag if it matches the snapshot, then keep the atomic write guard.
        if (previous?.startsWith('W/')) {
          const current = await head(path(file), { token })
          if (current.etag !== previous.slice(2)) throw new Conflict()
          previous = current.etag
        }
        await put(path(file), JSON.stringify(value), {
          access: 'private', token, contentType: 'application/json', addRandomSuffix: false,
          ...(previous ? { ifMatch: previous } : { allowOverwrite: false }),
        })
      } catch (error) {
        if (error instanceof BlobPreconditionFailedError) throw new Conflict()
        throw error
      }
    },
  }
}

// A file-backed sandbox for local editing and end-to-end tests. Never used on Vercel.
export function diskStorage(directory: string): Storage {
  const filePath = (file: FileName) => join(directory, file + '.json')
  function read(file: FileName) {
    try {
      const raw = readFileSync(filePath(file), 'utf8')
      return { value: JSON.parse(raw), etag: createHash('sha256').update(raw).digest('hex') }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    }
  }
  return {
    images: {
      async read(id) {
        try { return readFileSync(join(directory, imageFile(id))) }
        catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
          throw error
        }
      },
      async put(id, png) {
        mkdirSync(directory, { recursive: true, mode: 0o700 })
        writeFileSync(join(directory, imageFile(id)), png, { flag: 'wx', mode: 0o600 })
      },
      async remove(id) { unlinkSync(join(directory, imageFile(id))) },
    },
    async read(file) { return read(file) },
    async write(file, value, previous) {
      mkdirSync(directory, { recursive: true, mode: 0o700 })
      const lock = filePath(file) + '.lock'
      let fd: number
      try { fd = openSync(lock, 'wx', 0o600) } catch { throw new Conflict() }
      try {
        if ((read(file)?.etag ?? null) !== previous) throw new Conflict()
        const temp = filePath(file) + '-' + randomUUID()
        writeFileSync(temp, JSON.stringify(value), { flag: 'wx', mode: 0o600 })
        renameSync(temp, filePath(file))
      } finally {
        closeSync(fd)
        unlinkSync(lock)
      }
    },
  }
}

export function configuredStorage(): Storage | null {
  if (process.env.VERCEL_ENV === 'production') {
    const token = process.env.BLOB_READ_WRITE_TOKEN
    if (!token) throw new StoreUnavailable()
    return privateStorage(token)
  }
  if (process.env.VERCEL || process.env.VERCEL_ENV) return null
  const local = process.env.JOURNAL_STORE_DIR
  return local ? diskStorage(local) : null
}
