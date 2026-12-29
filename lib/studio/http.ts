import { NextResponse } from 'next/server'
import { SITE_URL } from '@/lib/constants'
import { LimitExceeded } from './storage'

export const sessionCookie = (production: boolean) => production ? '__Host-journal' : 'journal-sandbox'

export function reply(body: object, status = 200) {
  return NextResponse.json(body, {
    status, headers: { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Origin, Cookie, Sec-Fetch-Site' },
  })
}

export function trustedRequest(headers: Headers, production: boolean, type = 'application/json') {
  const origin = headers.get('origin')
  const host = headers.get('host')
  if (!origin || !host || headers.get('sec-fetch-site') !== 'same-origin' ||
    headers.get('x-journal-studio') !== '1' || headers.get('content-type') !== type) return false
  if (production) return origin === SITE_URL && host === new URL(SITE_URL).host
  return /^(?:127\.0\.0\.1|localhost):[0-9]+$/.test(host) && origin === 'http://' + host
}

export async function readBody(request: Request, limit: number) {
  if (Number(request.headers.get('content-length')) > limit) throw new LimitExceeded()
  const reader = request.body?.getReader()
  if (!reader) return null
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      throw new LimitExceeded()
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks)
}

export async function payload(request: Request) {
  const raw = await readBody(request, 512_000)
  try { return raw ? JSON.parse(raw.toString('utf8')) : null } catch { return null }
}
