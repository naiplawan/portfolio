import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Check, Cloud, Download, Eye, PenLine, Send, Share2 } from 'lucide-react'
import { hasSharing } from '@/lib/sharing'
import { isArticleLink, localize, type Entry } from '@/lib/journal/model'
import type { Locale } from '@/lib/i18n'
import type { Catalog, SavedDraft } from '@/lib/studio/catalog'
import { validate, type Draft, type Translation } from '@/lib/studio/drafts'
import { downloadEntry, errorMessage, studioAction, StudioError } from '@/lib/studio/client'
import { CopyFields, Settings } from './Fields'
import { Publish } from './Publish'
import { ShareFields } from './ShareFields'
import { journalSource } from '@/lib/studio/preview'
import type { ImageLibrary } from './ShareImages'

const ArticleContent = dynamic(() => import('@/components/journal/ArticleContent').then(m => m.ArticleContent))
type Mode = 'write' | 'preview' | 'review' | 'sharing'
type Props = {
  initial: Draft
  imported: boolean
  catalog: Catalog
  onSave: (saved: SavedDraft) => void
  onPublish: (catalog: Catalog, slug: string) => void
  back: (saved: boolean) => void
  expired: () => void
  library: ImageLibrary
  sharingLocale?: Locale
}

export function Editor({ initial, imported, catalog, onSave, onPublish, back, expired, library, sharingLocale }: Props) {
  const [draft, setDraft] = useState(initial)
  const [lang, setLang] = useState<Locale>(sharingLocale ?? 'th')
  const [mode, setMode] = useState<Mode>(sharingLocale ? 'sharing' : 'write')
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState('')
  const [edits, setEdits] = useState(imported ? 1 : 0)
  const [synced, setSynced] = useState(0)
  const dirty = edits !== synced
  const busy = saving || publishing
  const { entry } = draft
  const stale = !!draft.base && !catalog.articles.some(d => !d.trashed && d.slug === draft.slug && d.revision === draft.base)

  function change(patch: Partial<Draft>) {
    setDraft(current => ({ ...current, ...patch }))
    setEdits(n => n + 1)
    setError('')
  }
  function edit(patch: Partial<Translation>) {
    change({ entry: lang === 'th' ? { ...entry, th: { ...entry.th, ...patch } } : { ...entry, ...patch } })
  }
  function view(next: Mode) {
    setMode(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const save = useCallback(async () => {
    if (busy) return false
    if (!dirty) return true
    setSaving(true)
    setError('')
    try {
      const { id, entry, slug, revision, base } = draft
      const result = await studioAction<SavedDraft>({ action: 'save', id, entry, slug, revision, base })
      // Keep edits typed while this request was in flight.
      setDraft(current => ({ ...current, revision: result.revision, saved: result.saved, at: result.at }))
      setSynced(edits)
      onSave(result)
      return true
    } catch (e) {
      if (e instanceof StudioError && e.status === 401) expired()
      setError(errorMessage(e))
      return false
    } finally { setSaving(false) }
  }, [busy, dirty, draft, edits, onSave, expired])

  useEffect(() => {
    if (!dirty || busy || error) return
    const timer = window.setTimeout(() => { void save() }, 3500)
    return () => window.clearTimeout(timer)
  }, [dirty, busy, error, save])

  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty || busy) { e.preventDefault(); e.returnValue = true }
    }
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void save()
      }
    }
    window.addEventListener('beforeunload', warn)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('keydown', shortcut)
    }
  }, [busy, dirty, save])

  async function publish(clean: Entry) {
    if (busy || stale) return
    setPublishing(true)
    setError('')
    try {
      const { id, slug, revision, base } = draft
      const data = await studioAction<Catalog>({ action: 'publish', id, slug, entry: clean, base, revision })
      onPublish(data, slug)
    } catch (e) {
      if (e instanceof StudioError && e.status === 401) expired()
      setError(errorMessage(e))
    } finally { setPublishing(false) }
  }
  function preview() {
    const post = localize(draft, lang)
    const links = post.links.filter(l => isArticleLink(l.href))
    return <div className="j-article" lang={lang}><ArticleContent post={{ ...post, links }} locale={lang} preview /></div>
  }
  return <div className="st-editor">
    {mode !== 'preview' && <h1 className="sr-only">{mode === 'review' ? 'ตรวจและเผยแพร่บทความ' :
      draft.original ? 'แก้ไขบทความ' : 'เขียนบทความใหม่'}</h1>}
    <div className="st-toolbar">
      <div className="st-actions">
        <button className="st-icon" aria-label={sharingLocale ? 'กลับรายการ SEO' : 'กลับคลังบทความ'} disabled={busy} onClick={async () => {
          setLeaving(true)
          if (await save()) back(Boolean(draft.revision || dirty))
          else setLeaving(false)
        }}><ArrowLeft size={20} /></button>
        <span className="st-save" role="status">{saving ? 'กำลังบันทึกร่าง…' : dirty ? 'ยังไม่ได้บันทึก' :
          draft.revision ? <><Check size={14} /> บันทึกร่างแล้ว</> : draft.original ? 'ฉบับปัจจุบัน' : 'บทความใหม่'}</span>
      </div>
      <div className="st-actions st-edit-actions">
        <button className="st-icon" title="สำรองไฟล์" aria-label="สำรองไฟล์" onClick={() => downloadEntry(draft.slug, entry)}><Download size={18} /></button>
        <button disabled={busy || !dirty} className="st-button" onClick={() => void save()}><Cloud size={16} />บันทึกร่าง</button>
        <button disabled={publishing} aria-pressed={mode === 'write'} className="st-button" onClick={() => view('write')}><PenLine size={16} />เขียน</button>
        <button disabled={publishing} aria-pressed={mode === 'sharing'} className="st-button" onClick={() => view('sharing')}><Share2 size={16} />SEO และภาพแชร์</button>
        <button disabled={publishing} aria-pressed={mode === 'preview'} className="st-button" onClick={() => view('preview')}><Eye size={16} />ตัวอย่าง</button>
        <button disabled={publishing} className="st-button st-primary" onClick={() => view('review')}><Send size={16} />ตรวจและเผยแพร่</button>
      </div>
    </div>
    {draft.at && <p className="st-hint" role="status">ร่างนี้ตั้งเวลาเผยแพร่ไว้ การบันทึกการแก้ไขอัตโนมัติจะยกเลิกกำหนดเดิม โปรดตั้งเวลาใหม่หลังแก้ไข</p>}
    {(stale || error) && <div className="st-error" role="alert">
      <p>{error || 'ฉบับจริงมีการเปลี่ยนแปลงแล้ว ร่างนี้ยังอยู่ครบ แต่ไม่สามารถเขียนทับฉบับใหม่ได้'}</p>
      <div className="st-actions">
        <button className="st-text" onClick={() => downloadEntry(draft.slug, entry)}>สำรองร่างนี้</button>
        <button className="st-text" disabled={busy} onClick={() => {
          if (!dirty || confirm('ออกโดยไม่บันทึกการเปลี่ยนแปลงที่ยังค้างอยู่?')) back(false)
        }}>กลับคลังโดยไม่บันทึก</button>
      </div>
    </div>}
    {mode !== 'review' && <div className="st-languages" role="group" aria-label="ภาษาเนื้อหา">
      <button aria-pressed={lang === 'th'} onClick={() => setLang('th')}>ภาษาไทย</button>
      <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
    </div>}
    {mode === 'write' && <div inert={leaving} className="st-edit-grid">
      <CopyFields key={lang} data={lang === 'th' ? entry.th : entry} change={edit} />
      <Settings item={draft} change={change} />
    </div>}
    {mode === 'preview' && preview()}
    {mode === 'sharing' && <div inert={leaving}>
      <p className="st-path">/{lang === 'th' ? 'th/' : ''}journal/{draft.slug || '…'}</p>
      <ShareFields key={lang} base={journalSource(draft, lang)} locale={lang} library={library} published={draft.original?.status === 'published'}
        settings={(lang === 'th' ? entry.th : entry).sharing} other={(lang === 'th' ? entry : entry.th).sharing}
        change={sharing => edit({ sharing: hasSharing(sharing) ? sharing : undefined })} />
    </div>}
    {mode === 'review' && <Publish item={draft} validation={validate(draft, catalog.articles)}
      pending={busy || stale} publishing={publishing} fix={language => { if (language) setLang(language); view('write') }}
      sharing={language => { setLang(language); view('sharing') }} submit={publish} />}
  </div>
}
