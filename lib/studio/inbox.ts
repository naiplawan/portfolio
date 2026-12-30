import { createHash, randomUUID } from 'node:crypto'
import type { z } from 'zod'
import { inboxSchema, type leadCommand, type leadSchema, type Settings } from './control'
import { Conflict, LimitExceeded, type Storage } from './storage'

export async function inbox(store: Storage) {
  const file = await store.read('inbox')
  return { leads: inboxSchema.parse(file?.value ?? []), etag: file?.etag ?? null }
}

export function priceList(settings: Pick<Settings, 'prices'>) {
  return createHash('sha256').update(JSON.stringify(settings.prices)).digest('hex')
}

export function available(slot: Settings['slots'][number], leads: z.infer<typeof inboxSchema>, exclude?: string) {
  const start = Date.parse(slot.time)
  return !leads.some(
    (l) =>
      l.id !== exclude &&
      l.status === 'booked' &&
      l.slot &&
      Date.parse(l.slot) < start + slot.minutes * 60000 &&
      Date.parse(l.slot) + l.minutes * 60000 > start,
  )
}

export async function intake(store: Storage, data: z.infer<typeof leadSchema>, settings: Settings) {
  const { leads, etag } = await inbox(store)
  const now = Date.now()
  if (
    !settings.requests ||
    leads.length >= 500 ||
    leads.filter((l) => Date.parse(l.created) > now - 60000).length >= 12 ||
    leads.some((l) => l.email.toLowerCase() === data.email.toLowerCase() && Date.parse(l.created) > now - 60000)
  ) {
    throw new LimitExceeded()
  }
  const services = [...new Set(data.services)].map((index) => settings.prices[index])
  const slot = settings.slots.find((s) => s.time === data.slot)
  if (services.some((s) => !s) || (data.slot && (!slot || Date.parse(data.slot) <= now || !available(slot, leads))))
    throw new Conflict()
  leads.unshift({
    id: randomUUID(),
    revision: randomUUID(),
    created: new Date(now).toISOString(),
    status: 'new',
    note: '',
    name: data.name,
    email: data.email,
    message: data.message,
    slot: data.slot,
    minutes: slot?.minutes ?? 0,
    items: services.map((s) => s.th),
    amount: services.reduce((sum, s) => sum + s.baht, 0),
  })
  await store.write('inbox', leads, etag)
}

export async function manage(store: Storage, input: z.infer<typeof leadCommand>) {
  const { leads, etag } = await inbox(store)
  const item = leads.find((l) => l.id === input.id)
  if (!item || item.revision !== input.revision) throw new Conflict()
  if (input.status === 'delete') leads.splice(leads.indexOf(item), 1)
  else {
    if (input.status === 'booked') {
      if (!item.slot) throw new Conflict()
      if (!available({ time: item.slot, minutes: item.minutes }, leads, item.id)) throw new Conflict()
    }
    item.status = input.status
    item.note = input.note
    item.revision = randomUUID()
  }
  await store.write('inbox', leads, etag)
  return leads
}
