import type { NextRequest } from 'next/server'
import { finishGoogle } from '@/lib/studio/google'
import { configuredStorage } from '@/lib/studio/storage'

export async function GET(request: NextRequest) {
  const store = configuredStorage()
  if (!store) return new Response(null, { status: 404 })
  return finishGoogle(store, request, process.env.VERCEL_ENV === 'production')
}
