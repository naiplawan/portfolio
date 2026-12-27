import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { PROFESSIONAL_INFO } from '@/lib/constants'
import { liveArticles } from '@/lib/journal/live'
import { categories } from '@/lib/journal/model'

export const dynamic = 'force-static'
export const dynamicParams = true

export async function generateStaticParams() {
  return (await liveArticles('en')).flatMap(({ slug }) => [{ locale: 'en', slug }, { locale: 'th', slug }])
}

const fontDir = join(process.cwd(), 'node_modules/@fontsource/noto-sans-thai/files')

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params
  if (locale !== 'en' && locale !== 'th') return new Response(null, { status: 404 })
  const post = (await liveArticles(locale)).find(item => item.slug === slug)
  if (!post) return new Response(null, { status: 404 })
  const [thai, latin, image] = await Promise.all([
    readFile(join(fontDir, 'noto-sans-thai-thai-700-normal.woff')),
    readFile(join(fontDir, 'noto-sans-thai-latin-700-normal.woff')),
    readFile(join(process.cwd(), 'app/opengraph-image/lab.png')),
  ])
  const size = post.title.length > 92 ? 44 : post.title.length > 64 ? 51 : post.title.length > 44 ? 58 : 69
  const accent = '#1a743c'
  const title = [...new Intl.Segmenter(locale, { granularity: 'word' }).segment(post.title)]
    .map(part => part.segment).join(locale === 'th' ? '\u200b' : '')
  return new ImageResponse(
    <div style={{
      width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: '50px 60px',
      background: '#faf9f6', color: '#191715', fontFamily: 'Journal, Thai', fontWeight: 700,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, borderBottom: '2px solid #191715', paddingBottom: 20 }}>
        <span style={{ color: accent }}>~/journal</span>
        <span>{PROFESSIONAL_INFO.name}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', width: 705 }}>
        <span style={{ fontSize: 28, color: accent }}>{categories[post.category][locale]}</span>
        <div style={{ display: 'flex', fontSize: size, lineHeight: 1.32, marginTop: 20, letterSpacing: locale === 'en' ? -2 : 0,
          wordBreak: 'break-word', lineClamp: 4 }}>{title}</div>
      </div>
      {/* ImageResponse renders this data URI into a PNG at build time. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img width={407} height={326} src={'data:image/png;base64,' + image.toString('base64')} alt=""
        style={{ position: 'absolute', right: 38, top: 172 }} />
      <div style={{ display: 'flex', fontSize: 23, gap: 24, borderTop: '1px solid #b4b1a9', paddingTop: 16 }}>
        <span>{post.date}</span><span style={{ color: accent }}>{post.tags.slice(0, 3).map(tag => '#' + tag).join('   ')}</span>
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [
      { name: 'Journal', data: latin, weight: 700 },
      { name: 'Thai', data: thai, weight: 700 },
    ] },
  )
}
