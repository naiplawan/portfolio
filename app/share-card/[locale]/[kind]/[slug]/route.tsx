import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { PROFESSIONAL_INFO, SITE_URL } from '@/lib/constants'
import { contentFor } from '@/lib/content'
import { getProjectStories } from '@/lib/data/featured-projects'
import type { Locale } from '@/lib/i18n'

export const dynamic = 'force-static'
export const dynamicParams = false

function cards(locale: Locale) {
  const projects = getProjectStories(locale)
  const cases = projects.map(project => ({
    slug: project.slug, kind: 'projects', project, heading: project.title, caption: project.headline,
  }))
  const services = contentFor(locale).services.offers.flatMap(offer => {
    const project = projects.find(p => offer.exampleHref === '/projects/' + p.slug)
    return project ? [{
      slug: offer.slug, kind: 'services', project, heading: offer.heading, caption: offer.exampleName,
    }] : []
  })
  return [...cases, ...services]
}

export function generateStaticParams() {
  return (['en', 'th'] as const).flatMap(locale =>
    cards(locale).map(({ kind, slug }) => ({ locale, kind, slug })))
}

const fontDir = join(process.cwd(), 'node_modules/@fontsource/noto-sans-thai/files')

async function preview(file: string, slug: string) {
  const image = sharp(join(process.cwd(), 'public', file))
  const { width, height } = await image.metadata()
  const crop = Math.min(height, Math.round(width * 0.64))
  // Match the forecast view of the long simulator screenshot in ProjectPreview.
  const top = Math.round((height - crop) * (slug === 'perd-wai' ? 0.643 : 0.5))
  return image.extract({ left: 0, top, width, height: crop })
    .resize(1000, 640, { fit: 'cover' }).png().toBuffer()
}

type Props = { params: Promise<{ locale: string; kind: string; slug: string }> }

export async function GET(_request: Request, { params }: Props) {
  const { locale, kind, slug } = await params
  if (locale !== 'en' && locale !== 'th') return new Response(null, { status: 404 })
  const card = cards(locale).find(item => item.kind === kind && item.slug === slug)
  if (!card) return new Response(null, { status: 404 })
  const [latin, thai, image] = await Promise.all([
    readFile(join(fontDir, 'noto-sans-thai-latin-700-normal.woff')),
    readFile(join(fontDir, 'noto-sans-thai-thai-700-normal.woff')),
    preview(card.project.image, card.project.slug),
  ])
  const th = locale === 'th'
  const words = (text: string) => th ? [...new Intl.Segmenter('th', { granularity: 'word' }).segment(text)]
    .map(part => part.segment).join('\u200b') : text
  const size = card.heading.length > 52 ? 42 : card.heading.length > 21 ? 55 : 78
  const green = '#186736'
  return new ImageResponse(
    <div style={{
      width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: '44px 56px',
      backgroundColor: '#faf9f6', color: '#191715', fontFamily: 'Display, Thai', fontWeight: 700,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, paddingBottom: 16, borderBottom: '2px solid #191715' }}>
        <span style={{ color: green }}>~/{kind}</span><span>{PROFESSIONAL_INFO.name}</span>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 538 }}>
          <div style={{ display: 'flex', fontSize: size, lineHeight: th ? 1.29 : 1.14, letterSpacing: th ? 0 : -1.6,
            lineClamp: 4, wordBreak: 'break-word' }}>{words(card.heading)}</div>
          <div style={{ display: 'flex', color: '#55514b', fontSize: 26, marginTop: 20, lineHeight: 1.4,
            lineClamp: 3, wordBreak: 'break-word' }}>{words(card.caption)}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid #ccc8be', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', padding: '10px 14px', gap: 6, background: '#edeae5' }}>
            {[1, .65, .3].map(opacity => <div key={opacity} style={{ background: green, opacity, width: 9, height: 9, borderRadius: '50%' }} />)}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={'data:image/png;base64,' + image.toString('base64')} alt="" width={500} height={320} />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, borderTop: '1px solid #bbb7af', paddingTop: 15 }}>
        <span>{new URL(SITE_URL).host}</span>
        <span style={{ color: green }}>{card.project.technologies.slice(0, 3).join(' · ')}</span>
      </div>
    </div>, {
      width: 1200, height: 630,
      fonts: [{ name: 'Display', data: latin, weight: 700 }, { name: 'Thai', data: thai, weight: 700 }],
    },
  )
}
