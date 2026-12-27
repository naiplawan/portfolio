import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { FIRST_NAME, PROFESSIONAL_INFO } from '@/lib/constants'

export const dynamic = 'force-static'

const paper = '#faf9f6'
const ink = '#191715'
const muted = '#66615c'
const accent = '#1a743c'

export async function GET() {
  const picture = await readFile(join(process.cwd(), 'app/opengraph-image/lab.png'))
  return new ImageResponse(
    <div style={{
      display: 'flex', flexDirection: 'column', width: '100%', height: '100%',
      color: ink, backgroundColor: paper, padding: '52px 64px',
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        borderTop: '2px solid ' + ink, paddingTop: 18, fontSize: 26,
      }}>
        <div style={{ display: 'flex' }}>
          <span style={{ color: accent }}>~/</span>{PROFESSIONAL_INFO.name}
        </div>
        <span style={{ color: muted }}>{PROFESSIONAL_INFO.location}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'center' }}>
        <div style={{ display: 'flex', fontSize: 24, color: muted, marginBottom: 20 }}>
          <span style={{ color: accent }}>~/{FIRST_NAME.toLowerCase()}&nbsp;</span>$ whoami
        </div>
        <div style={{ display: 'flex', fontSize: 76, letterSpacing: -4, fontWeight: 700, lineHeight: 1 }}>
          Biologist turned
        </div>
        <div style={{ display: 'flex', fontSize: 86, letterSpacing: -4, fontWeight: 700, lineHeight: 1 }}>
          <span style={{ color: accent }}>developer</span><span style={{ marginLeft: -8 }}>.</span>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', color: muted, fontSize: 23 }}>
        <span style={{ width: 11, height: 11, backgroundColor: accent, marginRight: 14 }} />
        {PROFESSIONAL_INFO.title} · React, Next.js, TypeScript
      </div>
      <div style={{
        display: 'flex', position: 'absolute', top: 363, right: 92, width: 460, height: 194,
        backgroundImage: 'radial-gradient(ellipse, rgba(17,64,44,0.24), rgba(17,64,44,0) 68%)',
      }} />
      {/* ImageResponse embeds the local PNG directly in the generated card. */}
      <img src={'data:image/png;base64,' + picture.toString('base64')} width={555} height={444}
        alt="" style={{ position: 'absolute', top: 97, right: 48 }} />
    </div>,
    { width: 1200, height: 630 }
  )
}
