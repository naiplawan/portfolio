import { liveSite } from '@/lib/journal/live'
import { publishedPhoto } from '@/lib/studio/site'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { cardOptions, cardText } from '@/lib/card-graphics'
import sharp from 'sharp'
import { renderPageCard } from '@/app/opengraph-image/render'
import { PROFESSIONAL_INFO, SITE_URL } from '@/lib/constants'
import { contentFor } from '@/lib/content'
import { getProjectStories } from '@/lib/data/featured-projects'
import type { Locale } from '@/lib/i18n'

export const dynamic = 'force-static'
export const dynamicParams = false

function cards(locale: Locale, site?: import('@/lib/studio/control').Site) {
  const projects = getProjectStories(locale, site)
  const cases = projects.map(project => ({
    slug: project.slug, kind: 'projects', project, heading: project.title, caption: project.headline,
  }))
  const services = (site?.[locale].services ?? contentFor(locale).services).offers.map(offer => {
    const project = projects.find(p => offer.exampleHref === '/projects/' + p.slug)
    return {
      slug: offer.slug, kind: 'services', project, heading: offer.heading, caption: offer.exampleName,
    }
  })
  return [...cases, ...services]
}

export function generateStaticParams() {
  return (['en', 'th'] as const).flatMap(locale =>
    cards(locale).map(({ kind, slug }) => ({ locale, kind, slug })))
}

async function preview(file: string, slug: string) {
  const image = sharp(file.startsWith('/media/') ? await publishedPhoto(file) : join(process.cwd(), 'public', file))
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
  const card = cards(locale, await liveSite()).find(item => item.kind === kind && item.slug === slug)
  if (!card) return new Response(null, { status: 404 })
  if (!card.project) return renderPageCard('/services', locale, { heading: card.heading, title: card.caption })
  const [options, image] = await Promise.all([
    cardOptions(),
    preview(card.project.image, card.project.slug),
  ])
  const th = locale === 'th'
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
            lineClamp: 4, wordBreak: 'break-word' }}>{cardText(card.heading, locale)}</div>
          <div style={{ display: 'flex', color: '#55514b', fontSize: 26, marginTop: 20, lineHeight: 1.4,
            lineClamp: 3, wordBreak: 'break-word' }}>{cardText(card.caption, locale)}</div>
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
    </div>,
    options,
  )
}
