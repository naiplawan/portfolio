'use client'

import { useRef, useState } from 'react'
import { ArrowUpRight, BookOpenText, Download, ExternalLink, FilePenLine, Plus, RefreshCw, Search, Trash2, Upload } from 'lucide-react'
import { DarkModeToggle } from '@/components/ui/dark-mode-toggle'
import { useHydrated } from '@/components/ui/use-hydrated'
import { Illustration } from '@/components/journal/Illustration'
import { articleDate, categories, type Document } from '@/lib/journal/model'
import { draftEntry, loadDrafts, newEntry, persist, type Draft } from '@/lib/studio/drafts'
import { Editor } from './Editor'
import { downloadEntry, studioAction } from '@/lib/studio/client'

type Props = { published: Document[]; local: boolean; site: string }
type View = 'live' | 'drafts' | 'hidden'

export function Studio(props: Props) {
  const ready = useHydrated()
  return <main className="studio">
    <header className="st-top"><div className="st-width st-between">
      <div className="st-wordmark"><BookOpenText size={20} />Journal Studio</div>
      <div className="st-actions">
        <a className="st-open" href="/th/journal" target="_blank" rel="noreferrer">ดูบล็อก<ArrowUpRight size={15} /></a>
        <DarkModeToggle locale="th" />
      </div>
    </div></header>
    <div className="st-width">
      {ready ? <Workspace {...props} /> : <p className="py-10">กำลังเปิดคลังบทความ…<noscript> กรุณาเปิด JavaScript เพื่อใช้ตัวแก้ไข</noscript></p>}
    </div>
  </main>
}

function Workspace({ published, local, site }: Props) {
  const [docs, setDocs] = useState(published)
  const [stored, setStored] = useState(loadDrafts)
  const [view, setView] = useState<View>('live')
  const [active, setActive] = useState<Draft | null>(null)
  const [query, setQuery] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [notice, setNotice] = useState('')
  const [stats, setStats] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const drafts = stored.items
  const visible = docs.filter(doc => doc.entry.status === 'published')
  const hidden = docs.filter(doc => doc.entry.status !== 'published')
  const source = view === 'drafts' ? drafts : view === 'hidden' ? hidden : visible
  const results = source.filter(({ entry, slug }) => [entry.title, entry.th.title, slug, ...entry.tags]
    .join(' ').toLowerCase().includes(query.toLowerCase().trim()))

  function open(item: Draft | null) {
    setActive(item)
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function save(item: Draft) {
    const failed = !persist(item)
    setStored(s => ({ items: [item, ...s.items.filter(d => d.id !== item.id)], failed }))
    setActive(item)
  }
  function discard(item: Draft) {
    if (!confirm('ลบร่างนี้ออกจากเบราว์เซอร์? บทความใน GitHub จะยังอยู่ตามเดิม')) return
    if (!persist(item, true)) return setNotice('ลบไฟล์ไม่สำเร็จ ตรวจการตั้งค่าพื้นที่จัดเก็บของเบราว์เซอร์')
    setStored(s => ({ ...s, items: s.items.filter(d => d.id !== item.id) }))
  }
  function edit(doc?: Document) {
    const existing = doc && drafts.find(d => d.original && d.slug === doc.slug)
    if (existing && confirm('มีร่างของเรื่องนี้อยู่แล้ว ต้องการเขียนต่อจากร่างหรือไม่? กดยกเลิกเพื่อเปิดต้นฉบับแยกต่างหาก')) {
      open(existing)
      return
    }
    open({ id: crypto.randomUUID(), saved: '', slug: doc?.slug || '', entry: doc?.entry || newEntry(), original: doc?.entry || null })
  }
  async function load(input: File) {
    try {
      if (input.size > 4_000_000) throw new Error('large')
      const entry = draftEntry.parse(JSON.parse(await input.text()))
      const slug = input.name.replace(/\.json$/i, '')
      const original = docs.find(d => d.slug === slug)?.entry || null
      if (!original) entry.status = 'published'
      save({ id: crypto.randomUUID(), slug, entry, original, saved: new Date().toISOString() })
      window.scrollTo({ top: 0, behavior: 'instant' })
    } catch {
      setNotice('นำเข้าไม่ได้ โปรดเลือกไฟล์ .json ที่สำรองจาก Studio ขนาดไม่เกิน 4 MB')
    }
  }
  async function sync() {
    setSyncing(true)
    try {
      const result = await studioAction<{ articles: Document[] }>({ action: 'sync' })
      setDocs(result.articles)
      setNotice('ดึงบทความจาก main แล้ว ร่างในเบราว์เซอร์ยังอยู่ครบ')
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'เชื่อมต่อ GitHub ไม่สำเร็จ')
    } finally { setSyncing(false) }
  }

  if (active) return <Editor draft={active} docs={docs} save={save} failed={stored.failed} local={local}
    back={() => { if (active.saved) setView('drafts'); setQuery(''); open(null) }} />

  return <div className="st-library">
    <div className="st-between st-heading">
      <div>
        <div className="st-kicker">~/journal <span>/</span> {local ? 'local' : 'studio'}</div>
        <h1>คลังบทความ</h1>
        <p>เขียนสองภาษา ดูตัวอย่าง และส่งให้ตรวจผ่าน GitHub</p>
      </div>
      <div className="st-actions">
        <button className="st-button" onClick={() => file.current?.click()}><Upload size={16} />นำเข้า</button>
        <input ref={file} type="file" hidden accept=".json,application/json" aria-label="นำเข้าไฟล์บทความ" onChange={e => {
          const input = e.target.files?.[0]
          if (input) void load(input)
          e.target.value = ''
        }} />
        <button className="st-button st-primary" onClick={() => edit()}><Plus size={18} />เขียนบทความ</button>
      </div>
    </div>
    <div className="st-panel">
      <div className="st-actions">
        <button className="st-text" aria-expanded={stats} onClick={() => setStats(!stats)}>{stats ? 'ซ่อนสถิติ' : 'ดูสถิติและการค้นหา'}</button>
        <a className="st-text" href="https://github.com/naiplawan/portfolio/pulls" target="_blank" rel="noreferrer">งานรอตรวจบน GitHub<ArrowUpRight size={14} /></a>
        {local && <button className="st-text" onClick={sync} disabled={syncing}><RefreshCw size={14} />{syncing ? 'กำลังดึงข้อมูล…' : 'ดึงจาก GitHub'}</button>}
      </div>
      {stats && <Insights site={site} />}
      <p className="st-hint">ร่างเก็บในเบราว์เซอร์นี้เท่านั้น สำรองก่อนเปลี่ยนเครื่อง การส่งขึ้นเว็บต้องใช้สิทธิ์ในคลัง GitHub ของเจ้าของเว็บ</p>
    </div>
    {stored.failed && <p role="alert" className="st-error">พื้นที่จัดเก็บมีปัญหา กรุณาสำรองร่างก่อนปิดหน้านี้</p>}
    {notice && <p className="st-notice" role="status">{notice}</p>}
    <div className="st-between st-filter">
      <div className="st-languages" role="group" aria-label="สถานะบทความ">
        <button aria-pressed={view === 'live'} onClick={() => setView('live')}>เผยแพร่แล้ว ({visible.length})</button>
        <button aria-pressed={view === 'drafts'} onClick={() => setView('drafts')}>ร่างในเครื่อง ({drafts.length})</button>
        {local && <button aria-pressed={view === 'hidden'} onClick={() => setView('hidden')}>ซ่อน ({hidden.length})</button>}
      </div>
      <label className="st-search"><Search size={17} /><input type="search" placeholder="ค้นหาชื่อหรือแท็ก" aria-label="ค้นหาชื่อหรือแท็ก" value={query} onChange={e => setQuery(e.target.value)} /></label>
    </div>
    <ul className="st-rows">{results.map(doc => {
      const { entry, slug } = doc
      const draft = 'id' in doc ? doc as Draft : null
      const when = draft?.saved || entry.updated || entry.date
      return <li key={draft?.id || slug}>
        <Illustration visual={entry.visual} />
        <div className="st-info">
          <span>{draft?.review ? 'ส่งไป GitHub แล้ว' : draft ? 'ฉบับร่าง' : categories[entry.category].th}</span>
          <h2>{entry.th.title || entry.title || 'ยังไม่ได้ตั้งชื่อ'}</h2>
          <small>{slug || 'ยังไม่มี URL'} · {articleDate(when, 'th')}</small>
        </div>
        <div className="st-actions">
          {!draft && entry.status === 'published' && <a className="st-icon" href={'/th/journal/' + slug} target="_blank" rel="noreferrer" title="อ่านบนเว็บ" aria-label="อ่านบนเว็บ"><ExternalLink size={16} /></a>}
          {draft && <button className="st-icon" aria-label="ลบร่าง" onClick={() => discard(draft)}><Trash2 size={16} /></button>}
          <button className="st-icon" title="สำรองไฟล์" aria-label="สำรองไฟล์" onClick={() => downloadEntry(slug, entry)}><Download size={16} /></button>
          <button className="st-button" onClick={() => draft ? open(draft) : edit(doc)}><FilePenLine size={15} />{draft ? 'เปิดร่าง' : 'แก้ไข'}</button>
        </div>
      </li>
    })}</ul>
    {!results.length && <p className="st-blank">{query ? 'ไม่พบบทความที่ตรงกับคำค้น' : 'ไม่มีบทความในรายการนี้'}</p>}
  </div>
}

function Insights({ site }: { site: string }) {
  return <>
    <section className="st-insights" aria-label="เครื่องมือวัดผล">
    {[
      ['Vercel Analytics', 'ดูจำนวนเข้าชมและเว็บต้นทาง กรองเส้นทาง /journal และ /th/journal', 'https://vercel.com/naiplawans/portfolio-page/analytics'],
      ['Google Search Console', 'ตรวจการทำดัชนี คำค้น และการแสดงผลจาก AI สำหรับเว็บไซต์ที่ยืนยันสิทธิ์แล้ว', 'https://search.google.com/search-console'],
      ['Bing Webmaster Tools', 'ดู AI Performance สำหรับ URL ที่ถูกอ้างอิงในบริการที่รองรับ เมื่อมีข้อมูลเพียงพอ', 'https://www.bing.com/webmasters/'],
    ].map(([name, body, link]) => <a key={name} href={link} target="_blank" rel="noreferrer">
      <b>{name} <ArrowUpRight size={16} /></b><p>{body}</p>
    </a>)}
    </section>
    <details className="st-setup">
      <summary>ตั้งค่าการค้นหาและส่งแผนผังเว็บไซต์</summary>
      <ol>
        <li>ใช้บัญชีเจ้าของเว็บไซต์เพิ่ม <a href={site} target="_blank" rel="noreferrer">{site}</a> ใน Search Console แบบ URL prefix และใน Bing Webmaster Tools</li>
        <li>หากยังไม่ได้ยืนยัน เลือกวิธี HTML tag นำเฉพาะค่า <code>content</code> ไปตั้งที่ <a href="https://vercel.com/naiplawans/portfolio-page/settings/environment-variables" target="_blank" rel="noreferrer">Vercel → Environment Variables</a> สำหรับ Production</li>
        <li>ใช้ <code>GOOGLE_VERIFICATION_CODE</code> หรือ <code>BING_VERIFICATION_CODE</code> ตามบริการ แล้ว Redeploy และกลับไปกดยืนยัน</li>
        <li>ส่ง <a href={site + '/sitemap.xml'} target="_blank" rel="noreferrer">{site}/sitemap.xml</a> ในหัวข้อ Sitemaps ของแต่ละบริการ</li>
      </ol>
      <p>เมื่อมีข้อมูล ลองเทียบหน้าที่มีคนอ่านกับหน้าในรายงาน <a href="https://support.google.com/webmasters/answer/16984139" target="_blank" rel="noreferrer">Generative AI ของ Google</a> และ <a href="https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/" target="_blank" rel="noreferrer">AI Performance ของ Bing</a> ทั้งสองบริการครอบคลุมเฉพาะระบบที่รายงานระบุ</p>
    </details>
  </>
}
