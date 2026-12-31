import type { SeoField } from '@/lib/studio/seo-score'
import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Dna, FlaskConical, Monitor, RotateCcw } from 'lucide-react'
import { localPath, type Locale } from '@/lib/i18n'
import { artwork, displayCopy, hasSharing, imageDescription, limits, type Sharing } from '@/lib/sharing'
import { Field } from './Fields'
import { ImagePicker, type ImageLibrary } from './ShareImages'
import type { PreviewSource } from '@/lib/studio/preview'
import { SharePreview } from './SharePreview'
import { SeoScore } from './SeoScore'
import { useSeoReport } from './useSeo'

type Props = {
  focusField?: SeoField
  base: PreviewSource
  locale: Locale
  published: boolean
  settings?: Sharing
  other?: Sharing
  library: ImageLibrary
  change: (value: Sharing) => void
}
const icons = { lab: FlaskConical, dna: Dna, terminal: Monitor }

export function ShareFields({ focusField, base, locale, published, settings = {}, other, library, change }: Props) {
  const prefix = useId()
  const fields = useRef<HTMLDivElement>(null)
  const preview = useRef<HTMLElement>(null)
  function jump(target: HTMLElement | null) {
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ behavior: 'instant', block: 'start' })
  }
  useEffect(() => {
    if (focusField) jump(document.getElementById(prefix + focusField))
  }, [prefix, focusField])
  const [social, setSocial] = useState(!!settings.socialTitle || !!settings.socialDescription)
  const text = displayCopy(base, settings)
  const review = useSeoReport({ path: base.path, text, locale, published })
  const selected = [settings.image, other?.image].flatMap(item => item?.kind === 'upload' ? [item.id] : [])
  const design = settings.image?.kind === 'design' ? settings.image : undefined
  const edit = (patch: Sharing) => change({ ...settings, ...patch })
  const defaultAlt = imageDescription(locale, base.image.alt, text)
  return <>
    <SeoScore review={review} text={text} locale={locale}
      focus={field => jump(document.getElementById(prefix + field))} />
    <div className="st-share-grid">
      <div className="st-share-fields" ref={fields} tabIndex={-1}>
        <button className="st-jump st-text" onClick={() => jump(preview.current)}>ดูตัวอย่างด้านล่าง ↓</button>
        <section>
          <div className="st-between">
            <h2>ผลการค้นหา</h2>
            <button className="st-text" disabled={!hasSharing(settings)} onClick={() => {
              if (confirm('คืนค่าเริ่มต้นของข้อความและภาพแชร์เฉพาะภาษานี้? การเปลี่ยนแปลงจะยังไม่ขึ้นเว็บ')) {
                change({})
                setSocial(false)
              }
            }}><RotateCcw size={14} />คืนค่าเริ่มต้น</button>
          </div>
          <p className="st-hint">เว้นว่างเพื่อใช้ข้อความเดิมของหน้า ชื่อที่กรอกจะแสดงตามนี้โดยไม่เติมชื่อเจ้าของเว็บ</p>
          <Field id={prefix + 'title'} label="ชื่อสำหรับผลค้นหา" value={settings.title ?? ''} limit={limits.title}
            hint={review.report?.hints.title} placeholder={base.title || 'ใช้ชื่อบทความ'} change={title => edit({ title })} />
          <Field id={prefix + 'description'} label="คำอธิบายสำหรับผลค้นหา" value={settings.description ?? ''} rows={3} limit={limits.description}
            hint={review.report?.hints.description} placeholder={base.description || 'ใช้คำโปรยบทความ'} change={description => edit({ description })} />
          <details className="st-extra" open={social} onToggle={e => setSocial(e.currentTarget.open)}>
            <summary>ข้อความเมื่อแชร์ลิงก์ <ChevronDown size={16}/></summary>
            <p className="st-hint">Open Graph และ X จะใช้ข้อความผลค้นหา ยกเว้นช่องที่กรอกเพิ่มที่นี่</p>
            <Field label="ชื่อเมื่อแชร์" value={settings.socialTitle ?? ''} limit={limits.title}
              placeholder={text.title} change={socialTitle => edit({ socialTitle })} />
            <Field label="คำอธิบายเมื่อแชร์" value={settings.socialDescription ?? ''} limit={limits.description}
              rows={3} placeholder={text.description} change={socialDescription => edit({ socialDescription })} />
          </details>
        </section>
        <section className="st-art">
          <div className="st-between"><h2>ภาพแชร์ <span lang="en">OG Image</span></h2>
            <span className="st-hint">{design ? 'เทมเพลต' : settings.image ? 'รูปจากคลัง' : 'ภาพอัตโนมัติ'}</span>
          </div>
          <div className="st-art-options" role="group" aria-label="รูปแบบภาพแชร์">
            <button className="st-button" aria-pressed={!settings.image} onClick={() => {
              if (settings.image) edit({ image: undefined, alt: undefined })
            }}>ภาพเดิม</button>
            {(Object.keys(artwork) as (keyof typeof artwork)[]).map(art => {
              const Icon = icons[art]
              return <button className="st-button" key={art} aria-pressed={design?.art === art}
                onClick={() => edit({ image: { kind: 'design', headline: design?.headline ?? '', caption: design?.caption ?? '', art },
                  alt: design?.art === art ? settings.alt : undefined })}>
                <Icon size={17} />{artwork[art].th}
              </button>
            })}
          </div>
          {design && <div className="st-template-fields">
            <Field label="ข้อความบนภาพ" value={design.headline} limit={limits.headline} rows={2}
              placeholder={text.socialTitle || 'ใช้ชื่อเมื่อแชร์'} change={headline => edit({ image: { ...design, headline } })} />
            <Field label="ข้อความท้ายภาพ" value={design.caption} limit={limits.caption}
              placeholder="เช่น React · Next.js · TypeScript" change={caption => edit({ image: { ...design, caption } })} />
          </div>}
          <ImagePicker library={library} selected={selected} choose={id =>
            edit({ image: { kind: 'upload', id }, alt: settings.image?.kind === 'upload' && settings.image.id === id ? settings.alt : undefined })} />
          <Field label="คำอธิบายภาพ (Alt text)" value={settings.alt ?? ''} rows={2} limit={limits.alt}
            placeholder={defaultAlt} change={alt => edit({ alt })} hint="บรรยายสิ่งที่เห็นในภาพสำหรับผู้ใช้โปรแกรมอ่านหน้าจอ" />
        </section>
      </div>
      <aside ref={preview} tabIndex={-1} className="st-share-aside" aria-label="ตัวอย่างผลค้นหาและภาพแชร์">
        <button className="st-jump st-text" onClick={() => jump(fields.current)}>กลับไปแก้ไข ↑</button>
        <SharePreview base={base} locale={locale} value={settings} />
        <p className="st-hint">แต่ละแอปอาจตัดข้อความหรือครอปภาพต่างกัน</p>
        <details className="st-extra">
          <summary>ข้อมูลที่ระบบกำหนดให้ <ChevronDown size={16}/></summary>
          <dl>{[
            ['Canonical', localPath(locale, base.path)], ['ภาษา', locale === 'th' ? 'th_TH' : 'en_US'],
            ['X Card', 'summary_large_image'], ['ไฟล์', 'PNG · 1200 × 630'],
          ].map(([key, value]) => <div className="st-between" key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        </details>
      </aside>
    </div>
  </>
}
