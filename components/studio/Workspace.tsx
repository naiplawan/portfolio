import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import dynamic from 'next/dynamic'
import { Navigation } from './Navigation'
import { ServiceOptions, type ServiceChoice } from './ServiceOptions'
import type { View } from './navigationState'
import { Dashboard } from './Dashboard'
import type { SeoPage } from '@/lib/studio/seo-score'
import type { Locale } from '@/lib/i18n'
import type { ImageLibrary } from './ShareImages'
import { BarChart3, Check, Download, ExternalLink, Eye, EyeOff, FilePenLine, History, Plus, RefreshCw, RotateCcw, Search, Trash2, Upload } from 'lucide-react'
import { Illustration } from '@/components/journal/Illustration'
import { articleDate, categories, type Entry } from '@/lib/journal/model'
import type { Catalog, Edit, RecordItem, SavedDraft } from '@/lib/studio/catalog'
import { draftEntry, legacyDrafts, newEntry, type Draft } from '@/lib/studio/drafts'
import { downloadEntry, errorMessage, studioAction, StudioError } from '@/lib/studio/client'
import { Access } from './Access'
import { Editor } from './Editor'
import { SeoProvider } from './SeoDirectory'
import { Insights } from './Insights'

const ControlCenter = dynamic(() => import('./ControlCenter'), {
  loading: () => <p className="st-blank" role="status">กำลังเปิดเครื่องมือเว็บไซต์…</p>,
})

const SharingLibrary = dynamic(() => import('./SharingLibrary').then(module => module.SharingLibrary), {
  loading: () => <p className="st-blank" role="status">กำลังเปิดรายการหน้าเว็บ…</p>,
})

type Props = {
  catalog: Catalog
  services: ServiceChoice[]
  site: string
  update: Dispatch<SetStateAction<Catalog | undefined>>
  expired: () => void
  signedOut: () => void
}
type Folder = 'published' | 'drafts' | 'hidden' | 'trash'
const folders: Record<Folder, string> = {
  published: 'เผยแพร่แล้ว', drafts: 'ร่าง', hidden: 'ซ่อน', trash: 'ถังขยะ',
}
type Action = Exclude<Edit['action'], 'publish' | 'save'>
const actions: Record<Action, [string, string]> = {
  hide: ['ซ่อนบทความนี้จากเว็บทั้งสองภาษา? ลิงก์เดิมจะเปิดไม่ได้จนกว่าจะนำกลับมาเผยแพร่', 'ซ่อนบทความแล้ว'],
  show: ['เผยแพร่บทความนี้บนเว็บจริงทั้งสองภาษา?', 'เผยแพร่บทความแล้ว'],
  trash: ['ย้ายบทความนี้ไปถังขยะ? เนื้อหาทั้งสองภาษาจะหายจากเว็บ กู้คืนภายหลังได้', 'ย้ายไปถังขยะแล้ว'],
  restore: ['กู้คืนเป็นบทความที่ซ่อนไว้ เพื่อตรวจก่อนเผยแพร่อีกครั้ง?', 'กู้คืนแล้ว ดูได้ที่แท็บซ่อน'],
  purge: ['ลบเนื้อหาทั้งสองภาษาและประวัติของบทความนี้อย่างถาวร? การลบนี้ย้อนกลับไม่ได้', 'ลบบทความถาวรแล้ว'],
  discard: ['ลบร่างนี้ออกจากคลัง? บทความที่เผยแพร่แล้วจะยังอยู่', 'ลบร่างแล้ว'],
}

function when(value: string) {
  return new Date(value).toLocaleString('th-TH', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok', calendar: 'gregory',
  })
}

export function Workspace({ catalog, services, site, update, expired, signedOut }: Props) {
  const [folder, setFolder] = useState<Folder>('published')
  const [active, setActive] = useState<{ draft: Draft; imported: boolean }>()
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ message: string; slug?: string; failed?: boolean }>()
  const [stats, setStats] = useState(false)
  const [visit, setVisit] = useState(0)
  const [view, setView] = useState<View>(() => new URLSearchParams(location.search).has('google') ? 'traffic' : 'home')
  const [target, setTarget] = useState<SeoPage>()
  const guard = useRef<(() => boolean) | null>(null)
  const sharing = view === 'seo'
  const [language, setLanguage] = useState<Locale>('th')
  const [settings, setSettings] = useState(false)
  const [versions, setVersions] = useState('')
  const [legacy] = useState(legacyDrafts)
  const library: ImageLibrary = {
    items: catalog.uploads ?? [],
    add: item => update(data => data && ({ ...data, uploads: [item, ...data.uploads ?? []] })),
    remove: id => update(data => data && ({ ...data, uploads: data.uploads?.filter(item => item.id !== id) })),
    expired,
  }
  const file = useRef<HTMLInputElement>(null)
  const docs = [...catalog.articles].sort((a,b) => b.changed.localeCompare(a.changed))
  const groups = {
    published: docs.filter(doc => !doc.trashed && doc.entry.status === 'published'),
    drafts: catalog.drafts, hidden: docs.filter(doc => !doc.trashed && doc.entry.status === 'draft'),
    trash: docs.filter(doc => !!doc.trashed),
  }
  const source: (SavedDraft | RecordItem)[] = groups[folder]
  const results = source.filter(({ entry, slug }) => [entry.title, entry.th.title, slug, ...entry.tags]
    .join(' ').toLowerCase().includes(query.toLowerCase().trim()))

  function navigate(next: View, then?: () => void) {
    if (busy || guard.current?.() === false) return
    setTarget(undefined)
    open()
    setVisit(n => n+1)
    setView(next)
    setStats(false)
    then?.()
  }

  function repair(page: SeoPage, lang: Locale) {
    navigate('seo', () => {
      setLanguage(lang)
      setTarget(page)
      if ('doc' in page) edit(page.doc)
    })
  }

  function open(draft?: Draft, imported = false) {
    setActive(draft ? { draft, imported } : undefined)
    setNotice(undefined)
    setVersions('')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function tab(view: Folder) {
    setFolder(view)
    setQuery('')
    setVersions('')
  }
  function start(doc?: RecordItem, entry?: Entry, slug = '') {
    open({
      id: crypto.randomUUID(), slug: doc?.slug ?? slug, entry: entry || doc?.entry || newEntry(),
      saved: '', revision: null, base: doc?.revision ?? null, original: doc?.entry ?? null,
    }, !!entry)
  }
  function resume(item: SavedDraft) {
    const original = item.base && docs.find(doc => item.slug === doc.slug)
    open({ ...item, original: original ? original.entry : null })
  }
  function edit(doc: RecordItem) {
    const saved = catalog.drafts.find(d => d.base === doc.revision && d.slug === doc.slug)
    if (saved && confirm('มีร่างของบทความนี้แล้ว ต้องการเขียนต่อจากร่างหรือไม่? กดยกเลิกเพื่อเริ่มจากฉบับปัจจุบัน')) {
      resume(saved)
    } else start(doc)
  }
  function imported(entry: Entry, slug: string) {
    const existing = docs.find(d => d.slug === slug)
    if (existing?.trashed) {
      setNotice({ failed: true, message: 'URL นี้อยู่ในถังขยะ ให้กู้คืนบทความก่อนนำเข้า' })
      return
    }
    if (existing && !confirm('พบ URL นี้ในคลังแล้ว ต้องการนำเข้าเป็นร่างแก้ไขบทความเดิมหรือไม่?')) return
    start(existing, { ...entry, status: existing?.entry.status ?? 'published' }, slug.slice(0,86))
  }
  async function load(input: File) {
    try {
      if (input.size > 512_000) throw new Error()
      const entry = draftEntry.parse(JSON.parse(await input.text()))
      imported(entry, input.name.replace(/\.json$/i, ''))
    } catch {
      setNotice({ failed: true, message: 'นำเข้าไม่ได้ เลือกไฟล์บทความ .json ขนาดไม่เกิน 512 KB' })
    }
  }
  function fail(error: unknown) {
    if (error instanceof StudioError && error.status === 401) expired()
    else setNotice({ message: errorMessage(error), failed: true })
  }
  async function perform(action: Action, item: SavedDraft | RecordItem) {
    if (busy || !confirm((item.entry.th.title || item.entry.title || 'ร่างไม่มีชื่อ') + '\n' + actions[action][0])) return
    setBusy(true)
    try {
      const command: Edit = 'id' in item ? { action: 'discard', id: item.id, revision: item.revision } :
        { action: action as Exclude<Action, 'discard'>, slug: item.slug, revision: item.revision }
      const data = await studioAction<Catalog>(command)
      update(data)
      if (action === 'restore') tab('hidden')
      else if (action === 'show') tab('published')
      setNotice({ message: actions[action][1], slug: action === 'show' ? item.slug : undefined })
      window.scrollTo({ top: 0, behavior: 'instant' })
    } catch (e) { fail(e) }
    finally { setBusy(false) }
  }
  async function refresh(logout = false) {
    setBusy(true)
    try {
      if (logout) {
        await studioAction({ action: 'logout' })
        signedOut()
      } else {
        update(await studioAction<Catalog>({ action: 'read' }))
        setNotice({ message: 'โหลดข้อมูลล่าสุดแล้ว' })
      }
    } catch (e) { fail(e) }
    finally { setBusy(false) }
  }

  const create = () => navigate('posts', () => start())
  const go = (next: View) => navigate(next)
  if (settings) return <Access changing cancel={() => setSettings(false)} onAccess={async () => {
    setSettings(false)
    setView('posts')
    setNotice({ message: 'เปลี่ยนรหัสผ่านแล้ว และออกจากระบบในอุปกรณ์อื่นแล้ว' })
  }} />
  function content() {
    if (view === 'home') return <Dashboard catalog={catalog} articles={groups.published} go={go}
      create={create} edit={doc => navigate('posts', () => edit(doc))} repair={repair}
      resume={draft => navigate('posts', () => resume(draft))} drafts={() => navigate('posts', () => tab('drafts'))}/>
    if (view !== 'posts' && view !== 'seo') return <ControlCenter key={view} view={view} repair={repair} catalog={catalog} library={library} update={update}/>
    if (!active && !sharing) return libraryView()
    const editor = active && <Editor key={active.draft.id} focusField={target?.scores[language].issues[0]?.field} initial={active.draft} imported={active.imported} catalog={catalog} expired={expired}
      library={library} sharingLocale={sharing ? language : undefined}
      back={saved => { if (saved) tab('drafts'); setTarget(undefined); open() }}
      onSave={draft => update(data => data && ({ ...data, drafts: [draft, ...data.drafts.filter(d => d.id !== draft.id)] }))}
      onPublish={(data, slug) => {
        update(data)
        setView('posts')
        open()
        const live = data.articles.find(a => a.slug === slug)?.entry.status === 'published'
        tab(live ? 'published' : 'hidden')
        setNotice({ message: live ? 'เผยแพร่ทั้งสองภาษาแล้ว' : 'บันทึกบทความแบบซ่อนแล้ว', slug: live ? slug : undefined })
      }} />
    return sharing ? <SharingLibrary catalog={catalog} library={library} locale={language} setLocale={setLanguage}
        target={target} back={() => go('posts')}
        edit={doc => edit(doc)}
        update={record => update(data => data && ({
          ...data, pages: [record, ...(data.pages ?? []).filter(page => page.path !== record.path)],
        }))}
      >{editor}</SharingLibrary> : editor
  }

  function libraryView() {
    return <div className="st-library">
      <div className="st-between st-heading">
        <div>
          <h1>คลังบทความ</h1>
          <p>จัดการบทความภาษาไทยและอังกฤษบนเว็บเดียวกัน</p>
        </div>
        <div className="st-actions">
          <button disabled={busy} className="st-button" onClick={() => file.current?.click()}><Upload size={16} />นำเข้า</button>
          <input ref={file} type="file" hidden accept=".json,application/json" aria-label="นำเข้าไฟล์บทความ" onChange={e => {
            const input = e.target.files?.[0]
            if (input) void load(input)
            e.target.value = ''
          }} />
          <button disabled={busy} className="st-button st-primary" onClick={() => start()}><Plus size={18} />เขียนบทความ</button>
        </div>
      </div>
      <div className="st-panel">
        <div className="st-actions">
          <button className="st-text" aria-expanded={stats} onClick={() => setStats(!stats)}><BarChart3 size={16} />{stats ? 'ซ่อนสถิติ' : 'ดูสถิติและการค้นหา'}</button>
          <button className="st-text" onClick={() => refresh()} disabled={busy}><RefreshCw size={14} />{busy ? 'กำลังทำรายการ…' : 'โหลดข้อมูลล่าสุด'}</button>
        </div>
        {stats && <Insights site={site} current={catalog.verification}
          update={verification => update(data => data && ({ ...data, verification }))} />}
        <p className="st-hint">ร่างจะบันทึกอัตโนมัติในคลังส่วนตัว เปิดเขียนต่อจากเครื่องอื่นได้เมื่อเข้าสู่ระบบ</p>
        {legacy.length > 0 && <details className="st-setup"><summary>ร่างเดิมในเบราว์เซอร์นี้ ({legacy.length})</summary>
          {legacy.map(item => <button key={item.id} className="st-text" onClick={() => imported(item.entry, item.slug)}>
            นำเข้า · {item.entry.th.title || item.entry.title || item.slug} · {when(item.saved)}</button>)}
        </details>}
      </div>
      {notice && <div className={notice.failed ? 'st-error' : 'st-notice'} role={notice.failed ? 'alert' : 'status'}>
        <div className="st-actions">{!notice.failed && <Check size={17} />}{notice.message}
          {notice.slug && <>
            <a href={'/th/journal/' + notice.slug} target="_blank" rel="noreferrer">ดูภาษาไทย ↗</a>
            <a href={'/journal/' + notice.slug} target="_blank" rel="noreferrer">English ↗</a>
          </>}
        </div>
      </div>}
      <div className="st-between st-filter">
        <div className="st-languages" role="group" aria-label="สถานะบทความ">
          {(Object.keys(folders) as Folder[]).map(view => <button key={view} aria-pressed={folder === view}
            onClick={() => { tab(view); setNotice(undefined) }}>{folders[view]} ({groups[view].length})</button>)}
        </div>
        <label className="st-search"><Search size={17} /><input type="search" placeholder="ค้นหาชื่อหรือแท็ก" aria-label="ค้นหาชื่อหรือแท็ก" value={query} onChange={e => setQuery(e.target.value)} /></label>
      </div>
      <ul className="st-rows">{results.map(doc => {
        const { entry, slug } = doc
        const draft = 'id' in doc ? doc : undefined
        const article = 'previous' in doc ? doc : undefined
        const trash = !!article?.trashed
        const hidden = entry.status === 'draft'
        return <li key={draft?.id || slug}>
          <Illustration visual={entry.visual} />
          <div className="st-info">
            <span>{draft ? (draft.at ? 'ตั้งเวลาไว้ · ' + when(draft.at) : 'ฉบับร่าง') : categories[entry.category].th}</span>
            <h2>{entry.th.title || entry.title || 'ยังไม่ได้ตั้งชื่อ'}</h2>
            <small>{slug || 'ยังไม่มี URL'} · {draft ? when(draft.saved) : articleDate(entry.updated || entry.date, 'th')}</small>
          </div>
          <div className="st-actions">
            {article && !trash && !hidden && <a className="st-icon" href={'/th/journal/' + slug} target="_blank" rel="noreferrer" title="อ่านบนเว็บ" aria-label="อ่านบนเว็บ"><ExternalLink size={16} /></a>}
            {article && !trash && !!article.previous.length && <button className="st-icon" aria-label="ประวัติ" title="ประวัติ"
              aria-expanded={versions === slug} onClick={() => setVersions(versions === slug ? '' : slug)}><History size={17} /></button>}
            <button className="st-icon" title="สำรองไฟล์" aria-label="สำรองไฟล์" onClick={() => downloadEntry(slug, entry)}><Download size={16} /></button>
            <button disabled={busy} className="st-icon" title={draft ? 'ลบร่าง' : trash ? 'ลบถาวร' : 'ย้ายไปถังขยะ'}
              aria-label={draft ? 'ลบร่าง' : trash ? 'ลบถาวร' : 'ย้ายไปถังขยะ'}
              onClick={() => perform(draft ? 'discard' : trash ? 'purge' : 'trash', doc)}><Trash2 size={16} /></button>
            {article && !trash && <button className="st-button" disabled={busy} onClick={() => perform(hidden ? 'show' : 'hide', article)}>
              {hidden ? <><Eye size={16} />เผยแพร่</> : <><EyeOff size={16} />ซ่อน</>}</button>}
            {article && (trash ? <button className="st-button" disabled={busy} onClick={() => perform('restore', article)}>
              <RotateCcw size={16} />กู้คืน</button> : <button className="st-button" disabled={busy} onClick={() => edit(article)}>
              <FilePenLine size={15} />แก้ไข</button>)}
            {draft && <button className="st-button" disabled={busy} onClick={() => resume(draft)}><FilePenLine size={15} />เปิดร่าง</button>}
          </div>
          {article && versions === slug && !trash && <div className="st-history">
            <b>ประวัติ 3 รุ่นล่าสุด</b>
            <p className="st-hint">เปิดฉบับเก่าเป็นร่าง แล้วตรวจเนื้อหาก่อนนำขึ้นเว็บอีกครั้ง</p>
            {article.previous.map((version, i) => <button key={i} disabled={busy} className="st-text"
              onClick={() => start(article, { ...version.entry, status: entry.status })}>
              <RotateCcw size={15} />{when(version.changed)} · {version.entry.th.title}
            </button>)}
          </div>}
        </li>
      })}</ul>
      {!results.length && <p className="st-blank">{query ? 'ไม่พบบทความที่ตรงกับคำค้น' : 'ไม่มีบทความในรายการนี้'}</p>}
    </div>
  }
  return <ServiceOptions value={catalog.site?.published.th.services.offers ?? services}>
    <Navigation view={view} guard={guard} busy={busy} catalog={catalog} go={go} editing={!!active}
      newPost={create} edit={item => navigate('posts', () => edit(item))}
      account={() => navigate('posts', () => setSettings(true))}
      logout={() => navigate('posts', () => void refresh(true))}>
      <SeoProvider key={view + visit} catalog={catalog} expired={expired}>{content()}</SeoProvider>
    </Navigation>
  </ServiceOptions>
}
