import { useLeaveGuard } from './navigationState'
import type { SeoField } from '@/lib/studio/seo-score'
import { useEffect, useEffectEvent, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Check, Cloud, PenLine, Send, Trash2 } from 'lucide-react'
import { localPath, type Locale } from '@/lib/i18n'
import { cleanSharing, displayCopy, emptyPair, type PageEdit, type PageRecord, type SharePair, type SitePage } from '@/lib/sharing'
import { errorMessage, studioAction, StudioError } from '@/lib/studio/client'
import { ShareFields } from './ShareFields'
import type { ImageLibrary } from './ShareImages'
import { SharePreview } from './SharePreview'
import { ReviewScore } from './SeoScore'

type Props = {
  focusField?: SeoField
  page: SitePage
  initial?: PageRecord
  locale: Locale
  setLocale: (locale: Locale) => void
  library: ImageLibrary
  back: (published?: string) => void
  update: (record: PageRecord) => void
}

const serialized = (pair: SharePair) => JSON.stringify([cleanSharing(pair.th), cleanSharing(pair.en)])

export function PageEditor({ focusField, page, initial, locale, setLocale, library, back, update }: Props) {
  const [record, setRecord] = useState(initial)
  const [pair, setPair] = useState(initial?.draft ?? initial?.published ?? emptyPair)
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const published = record?.published ?? emptyPair()
  const dirty = serialized(pair) !== serialized(record?.draft ?? published)
  const changed = serialized(pair) !== serialized(published)
  const path = localPath(locale, page.path)
  const disabled = busy || conflict
  useLeaveGuard(dirty, busy)
  const saveShortcut = useEffectEvent((event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault()
      if (dirty && !disabled && !document.querySelector('dialog[open]')) void submit('savePage')
    }
  })

  useEffect(() => {
    window.addEventListener('keydown', saveShortcut)
    return () => window.removeEventListener('keydown', saveShortcut)
  }, [])

  useEffect(() => {
    if (!dirty && !busy) return
    function warn(e: BeforeUnloadEvent) { e.preventDefault(); e.returnValue = true }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, busy])

  async function submit(action: PageEdit['action']) {
    if (disabled) return
    if (action === 'discardPage' && !confirm('ลบร่างทั้งสองภาษาและกลับไปใช้ค่าที่เผยแพร่อยู่?')) return
    setBusy(true)
    setError('')
    try {
      const result = await studioAction<PageRecord>({
        action, path: page.path, value: pair, revision: record?.revision ?? null,
      })
      update(result)
      setRecord(result)
      setPair(result.draft ?? result.published)
      if (action === 'publishPage') back(page.path)
    } catch (e) {
      if (e instanceof StudioError && e.status === 401) library.expired()
      if (e instanceof StudioError && e.status === 409) setConflict(true)
      setError(errorMessage(e))
    } finally { setBusy(false) }
  }
  function switchView(next: boolean, lang = locale) {
    setLocale(lang)
    setReview(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return <div className="st-editor st-page-editor">
    <div className="st-toolbar">
      <div className="st-actions">
        <button className="st-icon" aria-label="กลับรายการ SEO" disabled={busy} onClick={() => {
          if (!dirty || confirm('ออกโดยไม่บันทึกสิ่งที่แก้ไขล่าสุด?')) back()
        }}><ArrowLeft size={20} /></button>
        <span className="st-save" role="status">
          {busy ? 'กำลังบันทึก…' : dirty ? 'ยังไม่ได้บันทึก' : record?.draft ? <><Check size={14} />บันทึกร่างแล้ว</> : 'ฉบับปัจจุบัน'}
        </span>
      </div>
      <div className="st-actions">
        {record?.draft && !review && <button disabled={disabled} className="st-icon" title="ลบร่างของหน้านี้" aria-label="ลบร่างของหน้านี้"
          onClick={() => submit('discardPage')}><Trash2 size={16} /></button>}
        <button disabled={disabled || !dirty} className="st-button" onClick={() => submit('savePage')}><Cloud size={16} />บันทึกร่าง</button>
        {review ? <button disabled={busy} className="st-button" onClick={() => switchView(false)}><PenLine size={16} />กลับไปแก้ไข</button> :
          <button disabled={disabled || !changed} className="st-button st-primary" onClick={() => switchView(true)}>
            <Send size={16} />ตรวจและเผยแพร่
          </button>}
      </div>
    </div>
    {error && <div className="st-error" role="alert">{error}
      {conflict && <button className="st-text" onClick={() => {
        if (confirm('โหลดข้อมูลล่าสุดและทิ้งการเปลี่ยนแปลงที่ยังไม่ได้บันทึกในหน้านี้?')) location.reload()
      }}>โหลดข้อมูลล่าสุด</button>}
    </div>}
    <div className="st-between st-page-title">
      <div>
        <h1>{review ? 'ตรวจข้อมูลก่อนเผยแพร่' : 'SEO และภาพแชร์'}</h1>
        <a className="st-path" href={path} target="_blank" rel="noreferrer">{path}<ArrowUpRight size={15}/></a>
      </div>
      {!review && <div className="st-languages" role="group" aria-label="ภาษาของหน้า">
        <button aria-pressed={locale === 'th'} onClick={() => setLocale('th')}>ภาษาไทย</button>
        <button aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>English</button>
      </div>}
    </div>
    {review ? <>
      <p className="st-hint">ตรวจทั้งสองภาษา เมื่อเผยแพร่แล้ว ข้อความและภาพใหม่จะเปลี่ยนบนหน้าที่เลือก โดยเนื้อหาบนหน้าเว็บยังเหมือนเดิม</p>
      <div className="st-share-review">{(['th', 'en'] as const).map(lang =>
        <div key={lang}>
          <div className="st-between">
            <button className="st-text" disabled={busy} onClick={() => switchView(false, lang)}>
              <PenLine size={15}/>{lang === 'th' ? 'แก้ไขภาษาไทย' : 'แก้ไข English'}
            </button>
            <span className="st-hint">{JSON.stringify(cleanSharing(pair[lang])) === JSON.stringify(published[lang]) ? 'เหมือนเดิม' : 'มีการแก้ไข'}</span>
          </div>
          <ReviewScore path={page.path} locale={lang} text={displayCopy(page[lang], pair[lang])} published />
          <SharePreview base={{ ...page[lang], path: page.path }} value={pair[lang]} locale={lang} />
        </div>)}</div>
      <div className="st-actions st-confirm">
        <button className="st-button" disabled={busy} onClick={() => switchView(false)}>แก้ไขต่อ</button>
        <button className="st-button st-primary" disabled={!changed || disabled} onClick={() => submit('publishPage')}>
          <Send size={16}/>{busy ? 'กำลังเผยแพร่…' : 'เผยแพร่ข้อมูลหน้าเว็บ'}
        </button>
      </div>
    </> : <div inert={busy}>
      <ShareFields focusField={focusField} key={locale} base={{ ...page[locale], path: page.path }} locale={locale} library={library} published
        settings={pair[locale]} other={pair[locale === 'th' ? 'en' : 'th']}
        change={value => setPair(current => ({ ...current, [locale]: value }))} />
    </div>}
  </div>
}
