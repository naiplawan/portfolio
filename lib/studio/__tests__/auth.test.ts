// @vitest-environment node
import { randomBytes } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { authenticate, authSchema, newOwner, requireSession, sessionSeconds, Throttled, Unauthorized, type Owner } from '../auth'
import { Conflict, type Storage } from '../storage'

const secret = () => randomBytes(24).toString('hex')

function fixture() {
  const { owner, code } = newOwner()
  let current = owner
  let etag = 1
  const store: Storage = {
    async read() { return { value: current, etag: String(etag) } },
    async write(_file, value, previous) {
      if (previous !== String(etag)) throw new Conflict()
      current = value as Owner
      etag++
    },
  }
  return { code, store, inspect: () => current }
}

describe('Studio owner authentication', { timeout: 20_000 }, () => {
  it('requires a one-time code and never stores raw credentials or session tokens', async () => {
    const { code, store, inspect } = fixture()
    const password = secret()
    expect(authSchema.safeParse({ action: 'activate', password: 'weak', code }).success).toBe(false)
    expect(JSON.stringify(inspect())).not.toContain(code)
    await expect(authenticate(store, { action: 'activate', password, code: randomBytes(32).toString('base64url') }, 'client')).rejects.toThrow(Unauthorized)
    await expect(authenticate(store, { action: 'login', password }, 'client')).rejects.toThrow(Unauthorized)
    expect(inspect().failures).toEqual([])
    await expect(requireSession(store)).rejects.toThrow(Unauthorized)
    const action = { action: 'activate' as const, code, password }
    const session = await authenticate(store, action, 'client')
    await expect(authenticate(store, action, 'client')).rejects.toThrow(Unauthorized)
    await requireSession(store, session!)
    for (const raw of [code, password, session!]) expect(JSON.stringify(inspect())).not.toContain(raw)
  })

  it('checks the current password, rotates all sessions, expires old cookies and revokes on logout', async () => {
    const { code, store } = fixture()
    const password = secret()
    const first = await authenticate(store, { action: 'activate', code, password }, 'one')
    const second = await authenticate(store, { action: 'login', password }, 'two')
    await expect(requireSession(store, 'forged')).rejects.toThrow(Unauthorized)
    const change = { action: 'changePassword' as const, current: password, password: secret() }
    await expect(authenticate(store, change, 'one', 'invalid')).rejects.toThrow(Unauthorized)
    await expect(authenticate(store, { ...change, current: secret() }, 'one', first!)).rejects.toThrow(Unauthorized)
    const replacement = await authenticate(store, change, 'one', first!)
    await expect(requireSession(store, first!)).rejects.toThrow(Unauthorized)
    await expect(requireSession(store, second!)).rejects.toThrow(Unauthorized)
    await requireSession(store, replacement!)
    await expect(authenticate(store, { action: 'login', password }, 'two')).rejects.toThrow(Unauthorized)
    await authenticate(store, { action: 'logout' }, 'one', replacement!)
    await expect(requireSession(store, replacement!)).rejects.toThrow(Unauthorized)
    const session = await authenticate(store, { action: 'login', password: change.password }, 'two')
    try {
      vi.spyOn(Date, 'now').mockReturnValue(Date.now() + (sessionSeconds + 2) * 1000)
      await expect(requireSession(store, session!)).rejects.toThrow(Unauthorized)
    } finally { vi.restoreAllMocks() }
  })

  it('shares a bounded login cooldown across requests and ends it after the window', async () => {
    const { code, store } = fixture()
    const password = secret()
    await authenticate(store, { action: 'activate', code, password }, 'one')
    for (let i = 0; i < 6; i++) {
      await expect(authenticate(store, { action: 'login', password: secret() }, 'one')).rejects.toThrow(Unauthorized)
    }
    await expect(authenticate(store, { action: 'login', password }, 'one')).rejects.toThrow(Throttled)
    try {
      vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 601_000)
      expect(await authenticate(store, { action: 'login', password }, 'one')).toBeTruthy()
    } finally { vi.restoreAllMocks() }
  })
})
