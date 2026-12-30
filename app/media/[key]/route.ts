import { publishedPhoto } from '@/lib/studio/site'

export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  const bytes = /^[a-f0-9]{24}$/.test(key) && (await publishedPhoto('/media/' + key))
  if (!bytes) return new Response(null, { status: 404 })
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300' },
  })
}
