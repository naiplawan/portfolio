import type { SeoPage } from '@/lib/studio/seo-score'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowUpRight, Check, ChevronDown, ChevronRight, CircleAlert, ScanSearch, Search } from 'lucide-react'
import { SITE_URL } from '@/lib/constants'
import { localPath, type Locale } from '@/lib/i18n'
import type { PageRecord, SitePage } from '@/lib/sharing'
import type { Catalog, RecordItem } from '@/lib/studio/catalog'
import { useDirectory } from './useSeo'
import { ScoreGuide, ScoreMark } from './SeoScore'
import { checkSummary } from './usePageChecks'
import { PageEditor } from './PageEditor'
import type { ImageLibrary } from './ShareImages'

const groups = { all: 'ทั้งหมด', main: 'หน้าทั่วไป', projects: 'ผลงาน', services: 'บริการ', journal: 'บทความ' }
type Group = keyof typeof groups
type Props = {
  target?: SeoPage
  children?: ReactNode
  catalog: Catalog
  library: ImageLibrary
  back: () => void
  edit: (doc: RecordItem, locale: Locale) => void
  update: (record: PageRecord) => void
  locale: Locale
  setLocale: (locale: Locale) => void
}

export function SharingLibrary({ target, children, catalog, library, back, edit, update, locale, setLocale }: Props) {
  const [group, setGroup] = useState<Group>('all')
  const [query, setQuery] = useState('')
  const [order, setOrder] = useState('default')
  const [issuesOnly, setIssuesOnly] = useState(false)
  const { pages, images, reload, error, checks } = useDirectory()
  const [editing, setEditing] = useState<SitePage | undefined>(target && 'page' in target ? target.page : undefined)
  const [notice, setNotice] = useState('')

  // Keep filters, sort order and keyboard focus when returning from either editor.
  const selected = useRef<string | null>(null)
  useEffect(() => {
    if (!pages || children || editing || !selected.current) return
    const button = document.querySelector<HTMLButtonElement>('.st-site-row[data-path="' + localPath(locale, selected.current) + '"]')
    selected.current = null
    button?.focus({ preventScroll: true })
    button?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [pages, children, editing, locale])

  if (children) return children
  if (editing) return <PageEditor focusField={target?.path === editing.path ? target.scores[locale].issues[0]?.field : pages?.published.get(editing.path)?.scores[locale].issues[0]?.field} key={editing.path} page={editing} locale={locale} setLocale={setLocale}
    initial={catalog.pages?.find(item => item.path === editing.path)} library={library} update={update}
    back={published => {
      if (published) {
        selected.current = null
        setNotice(published)
        reload()
      }
      setEditing(undefined)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }} />

  const needle = query.trim().toLowerCase()
  const pasted = needle.startsWith(SITE_URL + '/') ? needle.slice(SITE_URL.length).split(/[?#]/)[0] : undefined
  const matching = (pages?.rows ?? []).filter(page => (group === 'all' || group === page.group) &&
    (pasted ? page.path === pasted || localPath('th', page.path) === pasted :
    [page.path, localPath('th', page.path), page.en.title, page.th.title, page.en.socialTitle, page.th.socialTitle]
      .join(' ').toLowerCase().includes(needle)))
  const attention = matching.filter(page => page.scores[locale].issues.length)
  const results = issuesOnly ? attention : matching
  const summary = (path: string) => checkSummary(checks.results[localPath(locale, path)])
  const priority = (path: string) => {
    const status = summary(path)
    return status ? status.ok ? 2 : 0 : 1
  }
  const inspected = results.filter(row => summary(row.path))
  const failed = inspected.filter(row => !summary(row.path)?.ok).length
  const progress = checks.progress
  if (order === 'live') results.sort((a, b) => priority(a.path) - priority(b.path))
  else if (order !== 'default') results.sort((a, b) =>
    (a.scores[locale].score - b.scores[locale].score) * (order === 'low' ? 1 : -1))
  const average = matching.length
    ? Math.round(matching.reduce((total, row) => total + row.scores[locale].score, 0) / matching.length * 10) / 10 : null

  return <div className="st-library st-sharing-list">
    <button className="st-text" onClick={back}><ArrowLeft size={17}/>กลับคลังบทความ</button>
    <div className="st-between st-heading">
      <div>
        <h1>SEO และภาพแชร์</h1>
        <p>ดูคะแนนชื่อและคำอธิบายของแต่ละหน้าที่เผยแพร่</p>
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
      <button className="st-text" onClick={reload}>ลองอีกครั้ง</button></p> :
      !pages || !images ? <p role="status" className="st-hint">กำลังเปิดรายการหน้าเว็บ…</p> : <>
        <div className="st-seo-overview">
          <div className="st-seo-stats">
            <div><span>คะแนน SEO เฉลี่ย</span>
              <strong>{average ?? '–'}<small>/100</small></strong>
            </div>
            <div><span>ผ่านครบ</span><strong>{matching.length - attention.length}<small>หน้า</small></strong></div>
            <div><span>ควรปรับ</span><strong>{attention.length}<small>หน้า</small></strong></div>
          </div>
          <button className="st-button" aria-pressed={issuesOnly} onClick={() => setIssuesOnly(!issuesOnly)}>
            {issuesOnly && <Check size={16} />}เฉพาะหน้าที่ควรปรับ
          </button>
          <details className="st-method">
            <summary>วิธีคิดคะแนน <ChevronDown size={15} /></summary>
            <ScoreGuide />
          </details>
        </div>
        <div className="st-between st-filter">
          <div className="st-languages" role="group" aria-label="ประเภทหน้า">
            {(Object.keys(groups) as Group[]).map(key => <button key={key} aria-pressed={group === key}
              onClick={() => setGroup(key)}>{groups[key]}</button>)}
          </div>
          <label className="st-search"><Search size={17}/><input aria-label="ค้นหาหน้าเว็บ" type="search"
            placeholder="ค้นหาชื่อหรือ URL" value={query} onChange={e => setQuery(e.target.value)} /></label>
        </div>
        <div className="st-between st-seo-order">
          <p className="st-hint" role="status">{results.length} จาก {pages.rows.length} หน้า · {locale === 'th' ? 'ภาษาไทย' : 'English'}</p>
          {progress ? <button className="st-text st-scan" onClick={checks.stop}>หยุดตรวจ</button> :
            results.length > 0 && <button className="st-text st-scan" onClick={() => checks.run(results, locale)}>
              <ScanSearch size={16} />ตรวจเว็บจริง {results.length} หน้า
            </button>}
          <label>เรียงตาม
            <select aria-label="เรียงตาม" value={order} onChange={e => setOrder(e.target.value)}>
              <option value="default">ลำดับเว็บไซต์</option>
              <option value="low">คะแนนต่ำก่อน</option>
              <option value="high">คะแนนสูงก่อน</option>
              {(inspected.length > 0 || order === 'live') && <option value="live">เว็บที่มีปัญหาก่อน</option>}
            </select>
          </label>
        </div>
        <div role="status" className="st-scan-result st-hint">
          {progress ? <>กำลังตรวจเว็บจริง · {progress.locale === 'th' ? 'ภาษาไทย' : 'English'} · ตรวจแล้ว {progress.done}/{progress.total} หน้า</>
            : inspected.length > 0 && <>ผลตรวจเว็บจริงในรายการนี้ · ผ่านครบ {inspected.length - failed}/{inspected.length} หน้า
              {failed > 0 && <> · ควรตรวจ {failed} หน้า</>}</>}
        </div>
        <ul className="st-site-list">{results.map(item => {
          const path = localPath(locale, item.path)
          const score = item.scores[locale]
          const live = summary(item.path)
          const draft = 'doc' in item ? catalog.drafts.some(d => d.slug === item.doc.slug && d.base === item.doc.revision)
            : !!item.record?.draft
          function open() {
            selected.current = item.path
            if ('doc' in item) return edit(item.doc, locale)
            setEditing(item.page)
            setNotice('')
            window.scrollTo({ top: 0, behavior: 'instant' })
          }
          return <li key={item.path}>
            <button onClick={open} className="st-site-row" data-path={path}>
              {/* Render the same public image URL as the actual page. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={images[path]} loading="lazy" alt="" width={1200} height={630}/>
              <span className="st-site-summary">
                <span className="sr-only">แก้ไข SEO </span>
                <span className="st-site-state">{groups[item.group]}{item.custom[locale] && ' · ปรับแล้ว'}{draft && <b>มีร่าง</b>}</span>
                <strong lang={locale}>{item[locale].title}</strong>
                <span className="st-path">{path}</span>
                {score.issues[0] && <span className="desk-warning">{score.issues[0].detail}</span>}
              </span>
              <span className="st-row-score">
                <ScoreMark score={score.score} />
                <span>{score.issues.length ? 'ปรับได้ ' + score.issues.length + ' จุด' : 'ข้อความผ่านครบ'}</span>
                {live && <span className="st-live-result">{live.ok ? <Check size={14} /> : <CircleAlert size={14} />}
                  เว็บจริง {live.text}</span>}
              </span>
              <ChevronRight size={19}/>
            </button>
            <a aria-label={'ดูหน้าเว็บ ' + path} className="st-icon" href={path} target="_blank" rel="noreferrer"><ArrowUpRight size={18}/></a>
          </li>
        })}</ul>
        {!results.length && <div className="st-blank">
          <p>{matching.length ? 'ทุกหน้าที่เลือกผ่านเกณฑ์ครบแล้ว' : 'ไม่พบหน้าเว็บที่ตรงกับคำค้น'}</p>
          <button className="st-text" onClick={() => { setIssuesOnly(false); setGroup('all'); setQuery('') }}>แสดงทุกหน้า</button>
        </div>}
      </>}
  </div>
}
