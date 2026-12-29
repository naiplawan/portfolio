import { useEffect, useState } from 'react'
import { CircleAlert, Search, Share2 } from 'lucide-react'
import { SITE_URL } from '@/lib/constants'
import { localPath, type Locale } from '@/lib/i18n'
import type { PreviewSource } from '@/lib/studio/preview'
import { displayCopy, hasMissingGlyphs, imageDescription, type Sharing } from '@/lib/sharing'
import { previewImage, privateImage } from '@/lib/studio/client'

function Picture({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <span className="st-img-status"><CircleAlert size={18}/>โหลดภาพไม่ได้ กรุณาเลือกภาพใหม่</span>
  // Preview the exact bytes supplied to social clients, including owner-only, unreleased images.
  // eslint-disable-next-line @next/next/no-img-element
  return <img width={1200} height={630} src={src} alt={alt} onError={() => setFailed(true)} />
}

function Generated({ locale, data, alt }: { locale: Locale; data: string; alt: string }) {
  const [url, setUrl] = useState<string>()
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    let current = ''
    const timer = setTimeout(async () => {
      try {
        const blob = await previewImage(locale, JSON.parse(data), controller.signal)
        if (controller.signal.aborted) return
        current = URL.createObjectURL(blob)
        setUrl(current)
      } catch {
        if (!controller.signal.aborted) setUrl('')
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
      if (current) URL.revokeObjectURL(current)
    }
  }, [data, locale, retry])
  if (url === '') return <div className="st-img-status">
    สร้างภาพไม่ได้ <button className="st-text" onClick={() => { setUrl(undefined); setRetry(n => n + 1) }}>ลองอีกครั้ง</button>
  </div>
  return url ? <Picture src={url} alt={alt} /> : <span className="st-img-status">กำลังสร้างตัวอย่าง…</span>
}

export function SharePreview({ base, locale, value }: { base: PreviewSource; locale: Locale; value?: Sharing }) {
  const text = displayCopy(base, value)
  const image = text.image
  const alt = imageDescription(locale, base.image.alt, text, value)
  const generated = image?.kind === 'design' ? image : image ? undefined : base.journal
  const data = generated && JSON.stringify(generated)
  const src = image?.kind === 'upload' ? privateImage(image.id) : base.image.url
  const path = localPath(locale, base.path)
  const host = new URL(SITE_URL).hostname
  return <div className="st-share-preview">
    <div className="st-between st-preview-label"><span><Share2 size={15} />เมื่อแชร์ลิงก์</span><small>1200 × 630</small></div>
    {generated && hasMissingGlyphs(generated) && <p className="st-hint" role="status">
      ตัวอักษรที่ฟอนต์ไทยและอังกฤษไม่รองรับจะแสดงเป็น … เฉพาะบนภาพ หากต้องการให้เห็นครบ ให้อัปโหลดภาพที่จัดข้อความไว้แล้ว
    </p>}
    <div className="st-share-card">
      <div className="st-card-image">
        {data ? <Generated key={locale + data} data={data} alt={alt} locale={locale} /> :
          <Picture key={src} src={src} alt={alt}/>}
      </div>
      <div className="st-card-body" lang={locale}>
        <small>{host}</small>
        <strong>{text.socialTitle || '…'}</strong><p>{text.socialDescription || '…'}</p>
      </div>
    </div>
    <div className="st-preview-label"><span><Search size={15} />เมื่อค้นหา</span></div>
    <div className="st-search-result" lang={locale}>
      <small>{host + path}</small>
      <strong>{text.title || '…'}</strong>
      <p>{text.description || '…'}</p>
    </div>
  </div>
}
