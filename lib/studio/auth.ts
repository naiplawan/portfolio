import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { Conflict, readChecked, type Storage } from './storage'

export const sessionSeconds = 12 * 60 * 60
const failureWindow = 10 * 60 * 1000
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const passwordHash = z.object({ version: z.literal('scrypt-v1'), salt: digest, hash: digest })
const ownerSchema = z.object({
  version: z.literal(1),
  credential: z.discriminatedUnion('type', [
    z.object({ type: z.literal('activation'), digest }),
    z.object({ type: z.literal('password'), password: passwordHash }),
  ]),
  sessions: z.array(z.object({ digest, expires: z.number().int() })).max(8),
  failures: z.array(z.object({ key: digest, at: z.number().int() })).max(40),
})
export type Owner = z.infer<typeof ownerSchema>
export class Unauthorized extends Error {}
export class Throttled extends Error {}

const secret = () => randomBytes(32).toString('base64url')
const hash = (input: string) => createHash('sha256').update(input).digest('hex')
const equals = (a: string, b: string) => timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))

export function newOwner() {
  const code = secret()
  const owner: Owner = {
    version: 1, credential: { type: 'activation', digest: hash(code) }, sessions: [], failures: [],
  }
  return { code, owner }
}

const password = z.string().max(256).refine(value => [...value.normalize('NFC').trim()].length >= 15)
export const authSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('activate'), code: z.string().regex(/^[A-Za-z0-9_-]{43}$/), password }),
  z.object({ action: z.literal('login'), password: z.string().min(1).max(256) }),
  z.object({ action: z.literal('changePassword'), current: z.string().min(1).max(256), password }),
  z.object({ action: z.literal('logout') }),
])
export type AuthAction = z.infer<typeof authSchema>

async function derive(input: string, salt = randomBytes(32).toString('hex')) {
  const key = await new Promise<Buffer>((resolve, reject) => {
    scrypt(input.normalize('NFC'), Buffer.from(salt, 'hex'), 32, {
      N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024,
    }, (error, result) => error ? reject(error) : resolve(result))
  })
  return { version: 'scrypt-v1' as const, salt, hash: key.toString('hex') }
}

function validSession(account: Owner, token?: string) {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return false
  const candidate = hash(token)
  return account.sessions.some(session => session.expires > Date.now() && equals(session.digest, candidate))
}

export async function requireSession(store: Storage, token?: string) {
  if (!token) throw new Unauthorized()
  const { value } = await readChecked(store, 'owner', ownerSchema)
  if (!validSession(value, token)) throw new Unauthorized()
}

// Opaque session ids never enter the catalogue or browser JavaScript.
export async function authenticate(store: Storage, input: AuthAction | { action: 'confirm'; current: string }, address: string, token?: string) {
  const { value: owner, etag } = await readChecked(store, 'owner', ownerSchema)
  const now = Date.now()
  const active = owner.sessions.filter(s => s.expires > now && (!token || !equals(s.digest, hash(token))))
  if (input.action === 'logout') {
    if (validSession(owner, token)) await store.write('owner', { ...owner, sessions: active }, etag)
    return null
  }
  if ((input.action === 'changePassword' || input.action === 'confirm') && !validSession(owner, token)) throw new Unauthorized()
  // Invalid public requests must not lock out an owner who has not activated yet.
  const credential = owner.credential
  if ((credential.type === 'activation') !== (input.action === 'activate')) throw new Unauthorized()
  const key = hash(address)
  const recent = owner.failures.filter(f => f.at > now - failureWindow)
  if (recent.length >= 40 || recent.filter(f => f.key === key).length >= 6) throw new Throttled()

  let matched = false
  if (input.action === 'activate') {
    if (credential.type !== 'activation' || !equals(credential.digest, hash(input.code))) throw new Unauthorized()
    matched = true
  } else if (credential.type === 'password') {
    const checked = await derive(input.action === 'login' ? input.password : input.current, credential.password.salt)
    matched = equals(checked.hash, credential.password.hash)
  }
  if (!matched) {
    // Retain a bounded failure window even when the next request hits a different function instance.
    try {
      await store.write('owner', { ...owner, failures: [...recent, { key, at: now }] }, etag)
    } catch (error) {
      if (!(error instanceof Conflict)) throw error
    }
    throw new Unauthorized()
  }

  // Confirm sensitive settings without rotating or extending the current session.
  if (input.action === 'confirm') return null
  const session = secret()
  const account: Owner = {
    ...owner,
    credential: input.action === 'login' ? credential : { type: 'password', password: await derive(input.password) },
    failures: recent.filter(f => f.key !== key),
    sessions: [
      { digest: hash(session), expires: now + sessionSeconds * 1000 },
      ...(input.action === 'login' ? active.slice(0, 7) : []),
    ],
  }
  await store.write('owner', account, etag)
  return session
}
