import { createHash, randomUUID } from 'node:crypto'
import { closeSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { BlobPreconditionFailedError, get, put } from '@vercel/blob'
import type { ZodType } from 'zod'

export type FileName = 'owner' | 'catalog'
export type Snapshot<T> = { value: T; etag: string }
export interface Storage {
  read(file: FileName): Promise<Snapshot<unknown> | null>
  write(file: FileName, value: unknown, previous: string | null): Promise<void>
}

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
  return {
    async read(file) {
      const result = await get(path(file), { access: 'private', useCache: false, token })
      if (!result) return null
      if (!result.stream || !result.blob.etag) throw new StoreUnavailable()
      return { value: await new Response(result.stream).json(), etag: result.blob.etag }
    },
    async write(file, value, previous) {
      try {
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
