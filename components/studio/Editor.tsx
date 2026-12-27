import dynamic from 'next/dynamic'
import { useState } from 'react'
import { ArrowLeft, Check, Download, Eye, PenLine, Send } from 'lucide-react'
import { isArticleLink, localize, type Document } from '@/lib/journal/model'
import type { Locale } from '@/lib/i18n'
import { validate, type Draft, type Translation } from '@/lib/studio/drafts'
import { CopyFields, Settings } from './Fields'
import { downloadEntry } from '@/lib/studio/client'
import { Publish } from './Publish'

const ArticleContent = dynamic(() => import('@/components/journal/ArticleContent').then(m => m.ArticleContent))
type Mode = 'write' | 'preview' | 'review'

export function Editor({ draft, docs, local, back, save, failed }: {
  draft: Draft; docs: Document[]; local: boolean; back: () => void; save: (draft: Draft) => void; failed: boolean
}) {
  const [lang, setLang] = useState<Locale>('th')
  const [mode, setMode] = useState<Mode>(draft.review ? 'review' : 'write')
  const [busy, setBusy] = useState(false)
  const { entry } = draft
  function change(patch: Partial<Draft>) {
    save({ ...draft, review: undefined, ...patch, saved: new Date().toISOString() })
  }
  function edit(patch: Partial<Translation>) {
    change({ entry: lang === 'th' ? { ...entry, th: { ...entry.th, ...patch } } : { ...entry, ...patch } })
  }
  function view(next: Mode) {
    setMode(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function preview() {
    const post = localize(draft, lang)
    const links = post.links.filter(l => isArticleLink(l.href))
    return <div className="j-article" lang={lang}><ArticleContent post={{ ...post, links }} locale={lang} preview /></div>
  }
  return <div className="st-editor">
    {mode !== 'preview' && <h1 className="sr-only">{mode === 'review' ? 'ตรวจและส่งบทความ' :
      draft.original ? 'แก้ไขบทความ' : 'เขียนบทความใหม่'}</h1>}
    <div className="st-toolbar">
      <div className="st-actions">
        <button className="st-icon" aria-label="กลับคลังบทความ" disabled={busy} onClick={back}><ArrowLeft size={20} /></button>
        <span className="st-save" aria-live="polite">{failed ? 'เก็บร่างไม่สำเร็จ โปรดดาวน์โหลด' :
          draft.saved ? <><Check size={14} />เก็บร่างในเบราว์เซอร์แล้ว</> : 'กำลังดูต้นฉบับ'}</span>
      </div>
      <div className="st-actions">
        <button className="st-icon" title="สำรองไฟล์" aria-label="สำรองไฟล์" onClick={() => downloadEntry(draft.slug, entry)}><Download size={18} /></button>
        <button disabled={busy} aria-pressed={mode === 'write'} className="st-button" onClick={() => view('write')}><PenLine size={16} />เขียน</button>
        <button disabled={busy} aria-pressed={mode === 'preview'} className="st-button" onClick={() => view('preview')}><Eye size={16} />ตัวอย่าง</button>
        <button disabled={busy} className="st-button st-primary" onClick={() => view('review')}><Send size={16} />ตรวจและส่ง</button>
      </div>
    </div>
    {mode !== 'review' && <div className="st-languages" role="group" aria-label="ภาษาเนื้อหา">
      <button aria-pressed={lang === 'th'} onClick={() => setLang('th')}>ภาษาไทย</button>
      <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
    </div>}
    {mode === 'write' && <div className="st-edit-grid">
      <CopyFields key={lang} data={lang === 'th' ? entry.th : entry} change={edit} />
      <Settings item={draft} change={change} />
    </div>}
    {mode === 'preview' && preview()}
    {mode === 'review' && <Publish local={local} item={draft} validation={validate(draft, docs)}
      busy={busy} setBusy={setBusy} fix={language => { if (language) setLang(language); view('write') }}
      success={review => change({ review })} />}
  </div>
}
