import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { cardOptions, cardText } from '@/lib/card-graphics'
import sharp from 'sharp'
import { FIRST_NAME, PROFESSIONAL_INFO, SITE_URL } from '@/lib/constants'
import { contentFor } from '@/lib/content'
import { localPath, type Locale } from '@/lib/i18n'
import { artworkText, type CardPreview } from '@/lib/sharing'
import { mainCard, type MainPath } from '@/lib/share-images'

const ink = '#191715'
const accent = '#176934'
async function illustration(art: ReturnType<typeof mainCard>['art']) {
  if (art === 'lab') return readFile(join(process.cwd(), 'app/opengraph-image/lab.png'))
  // The two close-ups are transparent WebP posters from the same 3D scene.
  return sharp(join(process.cwd(), 'public/assets/lab', art + '.webp'))
    .trim({ threshold: 5 }).resize(900, 780, { fit: 'contain', background: '#00000000' }).png().toBuffer()
}

export async function renderPageCard(path: MainPath, locale: Locale, service?: { heading: string; title: string }) {
  const card = mainCard(path, locale)
  const { home, booking } = contentFor(locale)
  const art = service ? 'terminal' : card.art
  const th = locale === 'th'
  const heading = service?.heading ?? card.title
  const caption = service?.title ?? ({
    '/': PROFESSIONAL_INFO.title + ' · React · Next.js · TypeScript',
    '/about': th ? 'ชีววิทยา · การพัฒนาเว็บ' : 'Biology · Frontend development',
    '/projects': th ? 'กรณีศึกษา · ภาพหน้าจอ · โค้ด' : 'Case studies · Screenshots · Code',
    '/services': th ? 'เว็บไซต์ · เว็บแอป · ระบบหลังบ้าน' : 'Websites · Web apps · Internal tools',
    '/booking': booking.timeSlots.map(s => s.time).join('   ·   '),
    '/contact': th ? 'งานฟรีแลนซ์ · งานประจำ' : 'Freelance projects · Full-time roles',
    '/journal': th ? 'บันทึกนักพัฒนา' : 'Engineering journal',
  })[path]
  const lead = home.headline.slice(0, -1).map(word => word.word).join(th ? '' : ' ')
  const last = home.headline.at(-1)!.word
  const hero = path === '/' && lead.length > 0 && lead.length <= 17 && last.length <= 15
  const prompt = '~/' + FIRST_NAME.toLowerCase() + (path === '/' ? '' : localPath(locale, path))
  return renderCard(locale, art, heading, caption, prompt, hero ? [lead, last] : undefined)
}

type Design = Extract<CardPreview, { kind: 'design' }>
export function renderDesignCard(image: Design, locale: Locale) {
  return renderCard(locale, image.art, artworkText(image.headline), artworkText(image.caption), '~/' + FIRST_NAME.toLowerCase())
}

async function renderCard(locale: Locale, art: Design['art'], heading: string, caption: string,
  prompt: string, hero?: [string, string]) {
  const [options, picture] = await Promise.all([cardOptions(), illustration(art)])
  const th = locale === 'th'
  const imageWidth = art === 'lab' ? 522 : 462
  const height = art === 'lab' ? 418 : 400
  const size = heading.length > 55 ? 45 : heading.length > 39 ? 55 : th ? 66 : 61
  return new ImageResponse(
    <div style={{
      display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: '44px 56px',
      color: ink, backgroundColor: '#faf9f6', fontFamily: 'Display, Thai', fontWeight: 700,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, borderBottom: '2px solid ' + ink, paddingBottom: 16 }}>
        <span style={{ color: accent }}>{prompt}</span><span>{PROFESSIONAL_INFO.name}</span>
      </div>
      <div style={{ display: 'flex', flex: 1, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: art === 'lab' ? 575 : 613 }}>
          {hero ? <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 25, color: '#55514b', marginBottom: 16 }}>$ whoami</div>
            <div style={{ display: 'flex', fontSize: th ? 71 : 68, letterSpacing: th ? 0 : -3, lineHeight: 1.18 }}>
              {hero[0]}
            </div>
            <div style={{ display: 'flex', fontSize: th ? 74 : 83, letterSpacing: th ? 0 : -3, lineHeight: 1.2, color: accent }}>
              {hero[1] + (th ? '' : '.')}
            </div>
          </div> : <div style={{ display: 'block', fontSize: size, lineHeight: th ? 1.32 : 1.15,
            letterSpacing: th ? 0 : -2, wordBreak: 'break-word', lineClamp: 4 }}>{cardText(heading, locale)}</div>}
        </div>
        <img alt="" src={'data:image/png;base64,' + picture.toString('base64')} width={imageWidth} height={height}
          style={{ position: 'absolute', right: art === 'lab' ? -18 : 8, top: (432 - height) / 2 }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #bbb7af',
        paddingTop: 16, fontSize: 23 }}>
        <span style={{ display: 'block', maxWidth: 760, wordBreak: 'break-word', lineClamp: 1, color: accent }}>{caption}</span>
        <span>{new URL(SITE_URL).hostname}</span>
      </div>
    </div>,
    options,
  )
}
