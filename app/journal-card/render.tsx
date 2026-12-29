import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { cardOptions, cardText } from '@/lib/card-graphics'
import { PROFESSIONAL_INFO } from '@/lib/constants'
import type { Locale } from '@/lib/i18n'
import { categories, type Article } from '@/lib/journal/model'
import { artworkText } from '@/lib/sharing'

type Post = Pick<Article, 'title' | 'category' | 'date' | 'tags'>

export async function renderJournalCard(post: Post, locale: Locale) {
  const [options, image] = await Promise.all([
    cardOptions(),
    readFile(join(process.cwd(), 'app/opengraph-image/lab.png')),
  ])
  const size = post.title.length > 92 ? 44 : post.title.length > 64 ? 51 : post.title.length > 44 ? 58 : 69
  const accent = '#1a743c'
  const title = cardText(artworkText(post.title), locale)
  return new ImageResponse(
    <div style={{
      width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: '50px 60px',
      background: '#faf9f6', color: '#191715', fontFamily: 'Display, Thai', fontWeight: 700,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, borderBottom: '2px solid #191715', paddingBottom: 20 }}>
        <span style={{ color: accent }}>~/journal</span>
        <span>{PROFESSIONAL_INFO.name}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', width: 705 }}>
        <span style={{ fontSize: 28, color: accent }}>{categories[post.category][locale]}</span>
        <div style={{ display: 'block', fontSize: size, lineHeight: 1.32, marginTop: 20, letterSpacing: locale === 'en' ? -2 : 0,
          wordBreak: 'break-word', lineClamp: 4 }}>{title}</div>
      </div>
      {/* ImageResponse renders this data URI into a PNG. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img width={407} height={326} src={'data:image/png;base64,' + image.toString('base64')} alt=""
        style={{ position: 'absolute', right: 38, top: 172 }} />
      <div style={{ display: 'flex', fontSize: 23, gap: 24, borderTop: '1px solid #b4b1a9', paddingTop: 16 }}>
        <span>{artworkText(post.date)}</span>
        <span style={{ display: 'block', maxWidth: 880, wordBreak: 'break-word', lineClamp: 1, color: accent }}>
          {post.tags.slice(0, 3).map(tag => '#' + artworkText(tag)).join('   ')}
        </span>
      </div>
    </div>,
    options,
  )
}
