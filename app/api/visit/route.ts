import { recordVisit, visit } from '@/lib/studio/traffic'
import { configuredStorage } from '@/lib/studio/storage'
import { readBody, trustedRequest } from '@/lib/studio/http'

export async function POST(request: Request) {
  const store = configuredStorage()
  if (!store || !trustedRequest(request.headers, process.env.VERCEL_ENV === 'production'))
    return new Response(null, { status: 403 })
  try {
    const bytes = await readBody(request, 512)
    const data = visit.parse(JSON.parse(bytes?.toString() ?? ''))
    await recordVisit(store, data)
    return new Response(null, { status: 204 })
  } catch {
    return new Response(null, { status: 400 })
  }
}
