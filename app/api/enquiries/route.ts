import { configuredStorage, Conflict, LimitExceeded } from '@/lib/studio/storage'
import { leadSchema } from '@/lib/studio/control'
import { loadCatalog } from '@/lib/studio/catalog'
import { readBody, reply, trustedRequest } from '@/lib/studio/http'
import { z } from 'zod'
import { available, inbox, intake, priceList } from '@/lib/studio/inbox'

export async function GET() {
  const store = configuredStorage()
  if (!store) return reply({}, 404)
  const settings = (await loadCatalog(store)).value.site?.published.settings
  if (!settings?.requests) return reply({}, 404)
  const { leads } = await inbox(store)
  return reply(settings.slots.filter((s) => Date.parse(s.time) > Date.now() && available(s, leads)))
}

export async function POST(request: Request) {
  try {
    const store = configuredStorage()
    if (!store) return reply({}, 404)
    if (!trustedRequest(request.headers, process.env.VERCEL_ENV === 'production')) return reply({}, 403)
    const raw = await readBody(request, 12000)
    const data =
      raw && leadSchema.extend({ prices: z.string(), minutes: z.number() }).safeParse(JSON.parse(raw.toString('utf8')))
    if (!data?.success) return reply({}, 400)
    const settings = (await loadCatalog(store)).value.site?.published.settings
    if (!settings?.requests) return reply({}, 404)
    if (
      priceList(settings) !== data.data.prices ||
      (data.data.slot && settings.slots.find((s) => s.time === data.data.slot)?.minutes !== data.data.minutes)
    )
      return reply({}, 409)
    await intake(store, data.data, settings)
    return reply({ ok: true }, 201)
  } catch (e) {
    return reply(
      {},
      e instanceof Conflict ? 409 : e instanceof LimitExceeded ? 429 : e instanceof SyntaxError ? 400 : 503,
    )
  }
}
