import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, Search } from 'lucide-react'
import { localPath, type Locale } from '@/lib/i18n'
import { articleCopy, displayCopy, hasSharing, type PageRecord, type SharingIndex, type SitePage } from '@/lib/sharing'
import type { Catalog, RecordItem } from '@/lib/studio/catalog'
import { errorMessage, studioAction, StudioError } from '@/lib/studio/client'
import { PageEditor } from './PageEditor'
import type { ImageLibrary } from './ShareImages'

const groups = { all: 'ทั้งหมด', main: 'หน้าทั่วไป', projects: 'ผลงาน', services: 'บริการ', journal: 'บทความ' }
type Group = keyof typeof groups
type Props = {
  catalog: Catalog
  library: ImageLibrary
  back: () => void
  edit: (doc: RecordItem, locale: Locale) => void
  update: (record: PageRecord) => void
  locale: Locale
  setLocale: (locale: Locale) => void
}

export function SharingLibrary({ catalog, library, back, edit, update, locale, setLocale }: Props) {
  const [group, setGroup] = useState<Group>('all')
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState<SharingIndex>()
  const [editing, setEditing] = useState<SitePage>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reload, setReload] = useState(0)
  const { expired } = library
  useEffect(() => {
    let stopped = false
    studioAction<SharingIndex>({ action: 'pages' }).then(data => {
      if (!stopped) setIndex(data)
    }).catch(e => {
      if (stopped) return
      if (e instanceof StudioError && e.status === 401) expired()
      setError(errorMessage(e))
    })
    return () => { stopped = true }
  }, [reload, expired])

  if (editing) return <PageEditor key={editing.path} page={editing} locale={locale} setLocale={setLocale}
    initial={catalog.pages?.find(item => item.path === editing.path)} library={library} update={update}
    back={published => {
      if (published) {
        setNotice(published)
        setIndex(undefined)
        setReload(n => n + 1)
      }
      setEditing(undefined)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }} />

  const staticPages = (index?.pages ?? []).map(page => {
    const record = catalog.pages?.find(item => item.path === page.path)
    const settings = record?.published
    return {
      path: page.path, group: page.group, draft: !!record?.draft, custom: hasSharing(settings?.[locale]),
      th: displayCopy(page.th, settings?.th), en: displayCopy(page.en, settings?.en),
      open: () => { setEditing(page); setNotice(''); window.scrollTo({ top: 0, behavior: 'instant' }) },
    }
  })
  const articles = catalog.articles.filter(doc => !doc.trashed && doc.entry.status === 'published').map(doc => ({
    path: '/journal/' + doc.slug, group: 'journal' as const,
    draft: catalog.drafts.some(d => d.slug === doc.slug && d.base === doc.revision),
    custom: hasSharing((locale === 'th' ? doc.entry.th : doc.entry).sharing),
    th: displayCopy(articleCopy(doc.entry.th), doc.entry.th.sharing),
    en: displayCopy(articleCopy(doc.entry), doc.entry.sharing),
    open: () => edit(doc, locale),
  }))
  const pages = [...staticPages, ...articles]
  const results = pages.filter(page => (group === 'all' || group === page.group) &&
    [page.path, localPath('th', page.path), page.en.title, page.th.title, page.en.socialTitle, page.th.socialTitle]
      .join(' ').toLowerCase().includes(query.trim().toLowerCase()))

  return <div className="st-library st-sharing-list">
    <button className="st-text" onClick={back}><ArrowLeft size={17}/>กลับคลังบทความ</button>
    <div className="st-between st-heading">
      <div>
        <h1>SEO และภาพแชร์</h1>
        <p>เลือกหน้าเพื่อแก้ข้อความผลค้นหาและภาพตัวอย่างเมื่อแชร์ลิงก์</p>
      </div>
      <div className="st-languages" role="group" aria-label="ภาษาในรายการ">
        <button aria-pressed={locale === 'th'} onClick={() => setLocale('th')}>ภาษาไทย</button>
        <button aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>English</button>
      </div>
    </div>
    {notice && <div className="st-notice st-actions" role="status"><Check size={17}/>เผยแพร่ข้อมูลหน้าเว็บแล้ว
      <a href={localPath('th', notice)} target="_blank" rel="noreferrer">ดูภาษาไทย ↗</a>
      <a href={notice} target="_blank" rel="noreferrer">ดูภาษาอังกฤษ ↗</a>
    </div>}
    {error ? <p role="alert" className="st-error">{error}
      <button className="st-text" onClick={() => { setError(''); setReload(n => n + 1) }}>ลองอีกครั้ง</button></p> :
      !index ? <p role="status" className="st-hint">กำลังเปิดรายการหน้าเว็บ…</p> : <>
        <div className="st-between st-filter">
          <div className="st-languages" role="group" aria-label="ประเภทหน้า">
            {(Object.keys(groups) as Group[]).map(key => <button key={key} aria-pressed={group === key}
              onClick={() => setGroup(key)}>{groups[key]}</button>)}
          </div>
          <label className="st-search"><Search size={17}/><input aria-label="ค้นหาหน้าเว็บ" type="search"
            placeholder="ค้นหาชื่อหรือ URL" value={query} onChange={e => setQuery(e.target.value)} /></label>
        </div>
        <p className="st-hint" role="status">{results.length} จาก {pages.length} หน้า · ภาพและชื่อที่เผยแพร่อยู่</p>
        <ul className="st-site-list">{results.map(item => {
          const path = localPath(locale, item.path)
          return <li key={item.path}>
            <button onClick={item.open} className="st-site-row" data-path={path}>
              {/* Render the same public image URL as the actual page. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={index.images[path]} loading="lazy" alt="" width={1200} height={630}/>
              <span className="st-site-summary">
                <span className="sr-only">แก้ไข SEO </span>
                <span className="st-site-state">{groups[item.group]}{item.custom && ' · ปรับแล้ว'}{item.draft && <b>มีร่าง</b>}</span>
                <strong lang={locale}>{item[locale].title}</strong>
                <span className="st-path">{path}</span>
              </span>
              <ChevronRight size={19}/>
            </button>
            <a aria-label={'ดูหน้าเว็บ ' + path} className="st-icon" href={path} target="_blank" rel="noreferrer"><ArrowUpRight size={18}/></a>
          </li>
        })}</ul>
        {!results.length && <p className="st-blank">ไม่พบหน้าเว็บที่ตรงกับคำค้น</p>}
      </>}
  </div>
}
