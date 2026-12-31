import type { Locale } from '@/lib/i18n'
import type { SeoPage } from '@/lib/studio/seo-score'
import { useEffect, useState } from 'react'
import { navigation, useLeaveGuard, type View } from './navigationState'
import type { Catalog, SavedDraft } from '@/lib/studio/catalog'
import { stages, type Lead, type Site } from '@/lib/studio/control'
import { downloadJson, errorMessage, studioAction, StudioError } from '@/lib/studio/client'
import { articleSchema, articleSlug } from '@/lib/journal/model'
import { ImagePicker, type ImageLibrary } from './ShareImages'
import { bangkok, utc } from '@/lib/studio/time'
import { SiteEditor } from './SiteEditor'
import { Discovery, Traffic } from './Reports'

function QueueItem({ draft, update }: { draft: SavedDraft; update: (data: Catalog) => void }) {
  const [time, set] = useState(draft.at ? bangkok(draft.at) : '')
  const [status, show] = useState('')
  const [busy, pending] = useState(false)
  const ready =
    articleSchema.safeParse(draft.entry).success && articleSlug.test(draft.slug) && draft.entry.status === 'published'
  async function save(at: string | null) {
    if (at && Date.parse(at) <= Date.now()) return show('เลือกเวลาในอนาคต')
    if (!confirm(at ? 'ยืนยันเผยแพร่ร่างนี้ทั้งสองภาษาตามเวลาที่เลือก?' : 'ยกเลิกการตั้งเวลาและเก็บร่างไว้?')) return
    pending(true)
    try {
      update(await studioAction<Catalog>({ action: 'schedule', id: draft.id, revision: draft.revision, at }))
    } catch (e) {
      show(errorMessage(e))
    } finally {
      pending(false)
    }
  }
  return (
    <section className="cc-change">
      <h3>{draft.entry.th.title || draft.entry.title || 'ยังไม่มีชื่อ'}</h3>
      <p className="st-hint">
        /journal/{draft.slug} · {draft.at ? 'ตั้งไว้ ' + bangkok(draft.at).replace('T', ' ') : 'ฉบับร่าง'}
      </p>
      {ready ? (
        <>
          <p>{draft.entry.th.summary}</p>
          <p lang="en">
            {draft.entry.title} · {draft.entry.summary}
          </p>
          <label className="st-field">
            <span>วันและเวลาไทย</span>
            <input type="datetime-local" value={time} onChange={(e) => set(e.target.value)} />
          </label>
          <button className="st-button" disabled={busy || !time} onClick={() => save(utc(time))}>
            ตั้งเวลาเผยแพร่
          </button>
        </>
      ) : (
        <p>ตรวจเนื้อหา ภาษา สถานะเผยแพร่ และ URL ในคลังบทความให้ครบก่อนตั้งเวลา</p>
      )}
      {draft.at && (
        <button disabled={busy} className="st-text" onClick={() => save(null)}>
          ยกเลิกกำหนดการ
        </button>
      )}
      <p role="status">{status}</p>
    </section>
  )
}

function Customers() {
  const [items, set] = useState<Lead[]>()
  const [chosen, choose] = useState('')
  const [dirty, setDirty] = useState(false)
  const [query, search] = useState('')
  const [filter, stage] = useState('')
  const [message, show] = useState('')
  const [pending, busy] = useState(false)
  useLeaveGuard(dirty, pending)
  function leaveNote() {
    if (pending || (dirty && !confirm('ทิ้งบันทึกและสถานะที่ยังไม่ได้บันทึก?'))) return false
    setDirty(false)
    return true
  }
  const [version, refresh] = useState(0)
  useEffect(() => {
    let stop = false
    studioAction<Lead[]>({ action: 'inbox' })
      .then((rows) => {
        if (!stop) set(rows)
      })
      .catch((e) => show(errorMessage(e)))
    return () => {
      stop = true
    }
  }, [version])
  async function save(item: Lead, status: Lead['status'] | 'delete', note: string) {
    if (status === 'delete' && !confirm('ลบข้อมูลลูกค้านี้ถาวร?')) return
    busy(true)
    try {
      set(await studioAction<Lead[]>({ action: 'lead', id: item.id, revision: item.revision, status, note }))
      setDirty(false)
      if (status === 'delete') choose('')
      show(status === 'delete' ? 'ลบข้อมูลแล้ว' : 'บันทึกแล้ว กรุณาแจ้งลูกค้าทางอีเมลด้วยตนเอง')
    } catch (e) {
      show(e instanceof StudioError && e.status === 409 ? 'ตรวจเวลานัดซ้อนกันหรือโหลดข้อมูลล่าสุด' : errorMessage(e))
    } finally {
      busy(false)
    }
  }
  const list = items?.filter(
    (i) =>
      (!filter || i.status === filter) &&
      [i.name, i.email, i.message, ...i.items].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  const active = items?.find((item) => item.id === chosen)
  return (
    <>
      <h2>คำขอจากหน้านัดหมาย</h2>
      <div className="cc-numbers">
        <div>
          คำขอ<b>{items?.length ?? '–'}</b>
        </div>
        <div>
          รับงานแล้ว<b>{items?.filter((i) => i.status === 'won').length ?? '–'}</b>
        </div>
        <div>
          มูลค่าประเมินที่รับ (บาท)
          <b>
            {items
              ?.filter((i) => i.status === 'won')
              .reduce((sum, i) => sum + i.amount, 0)
              .toLocaleString() ?? '–'}
          </b>
        </div>
      </div>
      <div className="st-actions">
        <button
          className="st-text"
          disabled={pending}
          onClick={() => {
            if (leaveNote()) {
              choose('')
              refresh(version + 1)
            }
          }}
        >
          โหลดลูกค้าใหม่
        </button>
        <button
          className="st-text"
          disabled={!items?.length}
          onClick={() => downloadJson('customers.json', JSON.stringify(items, null, 2))}
        >
          สำรองข้อมูลลูกค้า
        </button>
      </div>
      <div className="desk-filters">
        <label className="st-field">
          <span>ค้นหาลูกค้า</span>
          <input value={query} onChange={(e) => search(e.target.value)} />
        </label>
        <label className="st-field">
          <span>ขั้นตอนงาน</span>
          <select value={filter} onChange={(e) => stage(e.target.value)}>
            <option value="">ทั้งหมด</option>
            {Object.entries(stages).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status">{message || (list ? list.length + ' รายการ' : 'กำลังโหลด…')}</p>
      <div className="desk-inbox">
        <div>
          {list?.map((item) => (
            <button
              key={item.id}
              aria-pressed={item.id === chosen}
              disabled={pending}
              onClick={() => {
                if (chosen !== item.id && leaveNote()) {
                  choose(item.id)
                  show('')
                }
              }}
            >
              <b>
                {stages[item.status]} · {item.name}
              </b>
              <small>
                {bangkok(item.created).replace('T', ' ')} · ฿{item.amount.toLocaleString()}
              </small>
            </button>
          ))}
          {list?.length === 0 && <p className="st-blank">ไม่มีคำขอในรายการนี้</p>}
        </div>
        {!active && !!list?.length && <p className="st-blank">เลือกลูกค้าเพื่อดูรายละเอียด</p>}
        {active && customer(active)}
      </div>
    </>
  )
  function customer(item: Lead) {
    return (
      <section key={item.revision} className="desk-customer">
        <h3>{item.name}</h3>
        <a className="st-text" href={'mailto:' + item.email}>
          {item.email}
        </a>
        <p>{item.message}</p>
        <p>
          {item.items.join(' · ')} · ฿{item.amount.toLocaleString()}
        </p>
        {item.slot && (
          <p>
            นัด {bangkok(item.slot).replace('T', ' ')} เวลาไทย · {item.minutes} นาที
          </p>
        )}
        <form
          onChange={() => setDirty(true)}
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            save(item, data.get('status') as Lead['status'], String(data.get('note')))
          }}
        >
          <fieldset disabled={pending}>
            <label className="st-field">
              <span>สถานะลูกค้า</span>
              <select name="status" defaultValue={item.status}>
                {Object.entries(stages).map(([k, v]) => (
                  <option key={k} disabled={k === 'booked' && !item.slot} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="st-field">
              <span>บันทึกส่วนตัว</span>
              <textarea rows={3} name="note" maxLength={2000} defaultValue={item.note} />
            </label>
            <div className="st-actions">
              <button className="st-button st-primary" disabled={pending}>
                บันทึกลูกค้า
              </button>
              <button type="button" className="st-text" disabled={pending} onClick={() => save(item, 'delete', '')}>
                ลบลูกค้า
              </button>
            </div>
          </fieldset>
        </form>
      </section>
    )
  }
}

export default function ControlCenter({
  catalog,
  library,
  update,
  view,
  repair,
}: {
  catalog: Catalog
  library: ImageLibrary
  update: (data: Catalog) => void
  repair: (page: SeoPage, lang: Locale) => void
  view: View
}) {
  const website = view === 'site' || view === 'settings'
  const [initial, set] = useState<Site>()
  const [error, show] = useState('')
  const [dirty, setDirty] = useState(false)
  useEffect(() => {
    if (website && !catalog.site)
      studioAction<Site>({ action: 'site' })
        .then(set)
        .catch((e) => show(errorMessage(e)))
  }, [catalog.site, website])
  const base = catalog.site?.published ?? initial
  return (
    <div className="st-library cc">
      <div className="st-heading">
        <h1>{navigation[view][0]}</h1>
      </div>
      {website &&
        (base ? (
          <SiteEditor
            settings={view === 'settings'}
            initial={base}
            catalog={catalog}
            library={library}
            update={update}
            dirty={dirty}
            setDirty={setDirty}
          />
        ) : (
          <p role="status">{error || 'กำลังโหลดเว็บไซต์…'}</p>
        ))}
      {view === 'traffic' && <Traffic />}
      {view === 'reports' && <Discovery repair={repair} catalog={catalog} update={update} />}
      {view === 'queue' && (
        <>
          <h2>ตั้งเวลาเผยแพร่</h2>
          <p>
            ใช้เวลาไทย ตรวจร่างทั้งสองภาษาก่อนตั้งเวลา ระบบตรวจทุก 15 นาที อาจช้ากว่านี้ตามคิว GitHub Actions
            การบันทึกร่างใหม่จะยกเลิกกำหนดการเดิม
          </p>
          {!catalog.drafts.length && <p className="st-hint">เริ่มจากบันทึกร่างในคลังบทความก่อน</p>}
          {catalog.drafts.map((d) => (
            <QueueItem key={d.revision} draft={d} update={update} />
          ))}
        </>
      )}
      {view === 'customers' && <Customers />}
      {view === 'media' && (
        <>
          <h2>คลังรูปภาพ</h2>
          <p>จัดเก็บภาพพร้อมใช้ในกรณีศึกษา ผลงานเพิ่มเติม และภาพแชร์</p>
          <ImagePicker library={library} selected={[]} standalone />
        </>
      )}
    </div>
  )
}
