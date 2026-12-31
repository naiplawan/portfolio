import type { SeoPage } from '@/lib/studio/seo-score'
import { useEffect, useRef, useState } from 'react'
import { errorMessage, studioAction } from '@/lib/studio/client'
import type { Counts } from '@/lib/studio/traffic'
import { competingPages } from '@/lib/studio/competing'
import type { Metrics, SearchRow } from '@/lib/studio/metrics'
import type { Catalog } from '@/lib/studio/catalog'
import { localPath, type Locale } from '@/lib/i18n'
import { SITE_URL } from '@/lib/constants'
import type { SharingIndex } from '@/lib/sharing'
import { seoDirectory } from '@/lib/studio/seo-score'
import { linkedService } from '@/lib/journal/model'
import { contentFor } from '@/lib/content'

function Chart({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]))
  return (
    <section>
      <h3>{title}</h3>
      <div className="cc-bars" aria-hidden>
        {rows.map(([date, n]) => (
          <span key={date} title={date + ' · ' + n} style={{ height: Math.max(1, (n / max) * 100) + '%' }} />
        ))}
      </div>
      <details>
        <summary>ตัวเลขรายวัน</summary>
        {rows.map(([day, n]) => (
          <p className="st-between" key={day}>
            <span>{day}</span>
            <b>{n.toLocaleString()}</b>
          </p>
        ))}
      </details>
    </section>
  )
}

function Queries({ rows }: { rows: SearchRow[] }) {
  return (
    <div className="cc-table">
      <table>
        <thead>
          <tr>
            <th>หน้า / คำค้น</th>
            <th>คลิก</th>
            <th>แสดงผล</th>
            <th>CTR</th>
            <th>อันดับเฉลี่ย</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={JSON.stringify(row.keys)}>
              <td>
                {row.keys.map((key) => (
                  <span key={key}>{key.replace(SITE_URL, '/').replace(/^\/\//, '/')} </span>
                ))}
              </td>
              <td>{row.clicks}</td>
              <td>{row.impressions}</td>
              <td>{(row.ctr * 100).toFixed(1)}%</td>
              <td>{row.position.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Traffic() {
  const [data, set] = useState<Metrics>()
  const [visits, counts] = useState<Counts>()
  const [period, days] = useState(28)
  const [today] = useState(() => Date.now())
  const [source, setSource] = useState('')
  const selected = (visits ?? []).filter(
    (r) =>
      (!source || source === r.source) && r.day >= new Date(today - (period - 1) * 86400000).toISOString().slice(0, 10),
  )
  function totals(field: 'path' | 'day') {
    const result = new Map<string, number>()
    for (const row of selected) result.set(row[field], (result.get(row[field]) ?? 0) + row.count)
    return [...result]
  }
  const byDay = new Map(totals('day'))
  const series: [string, number][] = Array.from({ length: period }, (_, i) => {
    const day = new Date(today - (period - i - 1) * 86400000).toISOString().slice(0, 10)
    return [day, byDay.get(day) ?? 0]
  })
  const [error, fail] = useState('')
  const [version, retry] = useState(0)
  const [connecting, connect] = useState(false)
  const [message, notify] = useState(() => {
    switch (new URLSearchParams(location.search).get('google')) {
      case 'denied': return 'บัญชีนี้อ่านเว็บไซต์ไม่ได้ กรุณาเลือกบัญชีที่มีสิทธิ์ใน Search Console'
      case 'cancelled': return 'ยกเลิกการเชื่อมต่อแล้ว'
      case 'expired': return 'คำขอหมดอายุ กรุณาเริ่มใหม่'
      case 'failed': return 'เชื่อมต่อไม่สำเร็จ กรุณาลองอีกครั้ง'
      default: return ''
    }
  })
  useEffect(() => {
    if (new URLSearchParams(location.search).has('google')) history.replaceState(null, '', location.pathname)
  }, [])
  async function changeGoogle(remove = false) {
    if (remove && !window.confirm('ลบการเชื่อมต่อ Google ของ Studio ทุกอุปกรณ์หรือไม่?')) return
    connect(true)
    notify('')
    try {
      if (!remove) {
        const { url } = await studioAction<{ url: string }>({ action: 'connectGoogle' })
        location.assign(url)
        return
      }
      await studioAction({ action: 'disconnectGoogle' })
      notify('ลบการเชื่อมต่อจาก Studio แล้ว')
      set(undefined)
      fail('')
      retry(n => n + 1)
    } catch (e) {
      notify(errorMessage(e))
    } finally {
      connect(false)
    }
  }
  useEffect(() => {
    let stop = false
    studioAction<Counts>({ action: 'traffic' })
      .then((rows) => {
        if (!stop) counts(rows)
      })
      .catch((e) => {
        if (!stop) fail(errorMessage(e))
      })
    studioAction<Metrics>({ action: 'metrics' })
      .then((d) => {
        if (!stop) set(d)
      })
      .catch((e) => {
        if (!stop) fail(errorMessage(e))
      })
    return () => {
      stop = true
    }
  }, [version])
  const { search, analytics } = data ?? {}
  const [query, filter] = useState('')
  const needle = query.trim().toLowerCase()
  const terms = search?.terms?.filter((r) => r.keys.join(' ').toLowerCase().includes(needle)) ?? []
  const candidates = terms
    .filter((row) => row.impressions >= 10 && row.position > 10 && !row.clicks)
    .sort((a, b) => b.impressions - a.impressions)
  const competing = competingPages(terms)
  return (
    <div>
      <h2>การเปิดหน้าเว็บ</h2>
      <div className="st-actions">
        {[7, 28, 90].map((n) => (
          <button className="st-button" key={n} aria-pressed={n === period} onClick={() => days(n)}>
            {n} วัน
          </button>
        ))}
        <label className="desk-select">
          แหล่งที่มา
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">ทั้งหมด</option>
            <option value="search">Search</option>
            <option value="ai">AI</option>
            <option value="direct">เข้าตรง</option>
            <option value="internal">ภายในเว็บ</option>
            <option value="other">อื่น ๆ</option>
          </select>
        </label>
      </div>
      <p className="st-hint">นับการเปิดหน้าตามวัน UTC รวมการเปิดซ้ำ เปิดใช้งานในตั้งค่าเว็บไซต์ → การเก็บสถิติ</p>
      {visits &&
        (selected.length ? (
          <>
            <div className="cc-numbers">
              <div>
                จำนวนเปิดหน้า<b>{selected.reduce((sum, r) => sum + r.count, 0)}</b>
              </div>
              <div>
                จาก Search<b>{selected.filter((r) => r.source === 'search').reduce((sum, r) => sum + r.count, 0)}</b>
              </div>
              <div>
                จาก AI<b>{selected.filter((r) => r.source === 'ai').reduce((sum, r) => sum + r.count, 0)}</b>
              </div>
            </div>
            <Chart title="จำนวนเปิดหน้ารายวัน" rows={series} />
            <details className="cc-details">
              <summary>ยอดเปิดรายหน้า</summary>
              {totals('path')
                .sort((a, b) => b[1] - a[1])
                .map(([url, n]) => (
                  <p className="st-between" key={url}>
                    {url}
                    <b>{n}</b>
                  </p>
                ))}
            </details>
          </>
        ) : (
          <p>ยังไม่มีข้อมูลในช่วงนี้</p>
        ))}
      <div className="st-between">
        <h2>Google Search Console · GA4</h2>
        <button
          className="st-text"
          onClick={() => {
            set(undefined)
            fail('')
            retry(version + 1)
          }}
        >
          โหลดรายงานใหม่
        </button>
      </div>
      <p className="st-hint" role="status">
        {error || (data ? data.from + ' – ' + data.to + ' · 28 วัน' : 'กำลังอ่านรายงาน…')}
      </p>
      {message && <p role="status">{message}</p>}
      {data?.google && data.google !== 'disabled' && (
        <div className="cc-details">
          <h3>Google Search Console</h3>
          <p className="st-hint">
            {data.google === 'connected' ? 'เชื่อมบัญชี Google แล้ว' :
              data.google === 'expired' ? 'ตรวจสอบการเชื่อมต่อไม่ได้ ลองโหลดอีกครั้งหรือเชื่อมบัญชีใหม่' :
                'เลือกบัญชีที่อ่านรายงานของเว็บไซต์นี้ได้'}
            {' · '}Studio ขอสิทธิ์อ่านอย่างเดียวและเก็บการเชื่อมต่อไว้สำหรับเจ้าของ Studio ทุกอุปกรณ์
          </p>
          <div className="st-actions">
            <button className="st-button st-primary" disabled={connecting} onClick={() => changeGoogle()}>
              {data.google === 'available' ? 'เชื่อมต่อ Google' : 'เชื่อมต่อ Google ใหม่'}
            </button>
            {data.google !== 'available' && (
              <button className="st-button" disabled={connecting} onClick={() => changeGoogle(true)}>ลบการเชื่อมต่อจาก Studio</button>
            )}
            <a className="st-text" href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">
              จัดการสิทธิ์ที่ Google ↗
            </a>
          </div>
        </div>
      )}
      {data?.errors.map((e) => (
        <p key={e}>{e}</p>
      ))}
      {!!data?.errors.length && (
        <details className="cc-details">
          <summary>วิธีเชื่อม Google ครั้งแรก</summary>
          <p>
            เปิด Search Console API และ Analytics Data API ใน Google Cloud แล้วให้บัญชีบริการอ่านทั้งสองพร็อพเพอร์ตี้
            ตั้งค่าฝั่งเซิร์ฟเวอร์ตามคู่มือก่อนโหลดรายงานใหม่
          </p>
          <a
            className="st-text"
            target="_blank"
            rel="noreferrer"
            href="https://github.com/naiplawan/portfolio/blob/main/docs/studio-center.md"
          >
            คู่มือเชื่อมต่อ ↗
          </a>
        </details>
      )}
      {analytics && (
        <>
          <div className="cc-numbers">
            <div>
              ผู้ใช้ที่ใช้งาน<b>{analytics.users}</b>
            </div>
            <div>
              การดูหน้าเว็บ<b>{analytics.days.reduce((s, r) => s + r[1], 0)}</b>
            </div>
            <div>
              ส่งคำขอสำเร็จ<b>{analytics.leads}</b>
            </div>
          </div>
          <Chart title="ยอดเปิดหน้าเว็บ" rows={analytics.days} />
          <h3>แหล่งที่มาจาก AI · เซสชัน</h3>
          {analytics.sources
            .filter(([source]) => /chatgpt|openai|perplexity|gemini|claude|copilot|grok/i.test(source))
            .map(([source, n]) => (
              <p key={source} className="st-between">
                {source}
                <b>{n}</b>
              </p>
            ))}
          <p className="st-hint">นับเฉพาะแหล่งที่ GA4 ระบุชื่อได้ ไม่รวมการเข้าชมที่ไม่มีข้อมูลต้นทาง</p>
          <details className="cc-details">
            <summary>ยอดเปิดรายหน้า</summary>
            {analytics.pages.map(([path, n]) => (
              <p key={path} className="st-between">
                {path}
                <b>{n}</b>
              </p>
            ))}
          </details>
        </>
      )}
      {search && (
        <>
          {search.days && <Chart title="คลิกจากผลค้นหา" rows={search.days.map((r) => [r.keys[0], r.clicks])} />}
          {(search.pages || search.terms) && (
            <label className="st-field">
              <span>ค้นหาหน้าหรือคีย์เวิร์ด</span>
              <input value={query} onChange={(e) => filter(e.target.value)} />
            </label>
          )}
          {search.pages && <Queries rows={search.pages.filter((r) => r.keys[0].toLowerCase().includes(needle))} />}
          {search.terms && (
            <>
              <h3>โอกาสเพิ่มเนื้อหา · {candidates.length}</h3>
              <p>แสดงอย่างน้อย 10 ครั้ง อันดับเฉลี่ยเกิน 10 และยังไม่มีคลิก ลองตรวจว่าหน้าปัจจุบันตอบคำถามครบหรือยัง</p>
              <Queries rows={candidates} />
              <h3>คำค้นที่มีหลายหน้าปรากฏ · {new Set(competing.map((r) => r.keys[0])).size}</h3>
              <p>เปรียบเทียบเจตนาของแต่ละหน้าก่อนตัดสินใจรวมเนื้อหา</p>
              <Queries rows={competing} />
              <details className="cc-details">
                <summary>คำค้นและหน้าเว็บ · สูงสุด 1,000 คู่</summary>
                <Queries rows={terms} />
              </details>
            </>
          )}
        </>
      )}
    </div>
  )
}

export function Discovery({
  catalog,
  update,
  repair,
}: {
  repair: (page: SeoPage, lang: Locale) => void
  catalog: Catalog
  update: (data: Catalog) => void
}) {
  const [status, message] = useState('')
  const [busy, pending] = useState(false)
  const [broken, setBroken] = useState<string[]>([])
  const [lang, setLang] = useState<'th' | 'en'>('th')
  const [path, pick] = useState('/')
  const [index, setIndex] = useState<SharingIndex>()
  useEffect(() => {
    studioAction<SharingIndex>({ action: 'pages' })
      .then(setIndex)
      .catch((e) => message(errorMessage(e)))
  }, [])
  const pages = index ? seoDirectory(index.pages, catalog.pages, catalog.articles).rows : []
  const current = pages.find((page) => page.path === path)
  const history = (catalog.history ?? []).filter((r) => r.path === path).reverse()
  const offers = (catalog.site?.published[lang] ?? contentFor(lang)).services.offers
  const docs = catalog.articles.filter((item) => !item.trashed && item.entry.status === 'published')
  const taskRef = useRef<AbortController | null>(null)
  useEffect(() => () => taskRef.current?.abort(), [])
  async function task(save: boolean) {
    pending(true)
    try {
      if (save) {
        update(await studioAction<Catalog>({ action: 'snapshot' }))
        message('บันทึกคะแนนทุกหน้าทั้งสองภาษาแล้ว')
        return
      }
      const controller = new AbortController()
      taskRef.current = controller
      const paths = new Set(pages.flatMap((p) => [p.path, localPath('th', p.path)]))
      const errors = new Set<string>()
      const targets = new Map<string, Set<string>>()
      const fragments = new Map<string, URL>()
      const media = new Map<string, string>()
      let count = 0
      for (const source of paths) {
        if (controller.signal.aborted) return
        message('กำลังตรวจหน้า ' + ++count + '/' + paths.size)
        try {
          const res = await fetch(source, {
            credentials: 'omit',
            redirect: 'error',
            mode: 'same-origin',
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
          })
          if (!res.ok) throw new Error()
          const doc = new DOMParser().parseFromString(await res.text(), 'text/html')
          targets.set(source, new Set([...doc.querySelectorAll('[id]')].map((el) => el.id)))
          for (const a of doc.querySelectorAll('a[href]')) {
            const url = new URL(a.getAttribute('href')!, SITE_URL + source)
            if (url.origin !== SITE_URL || /\.(pdf|xml|txt|png|webp|json)$/i.test(url.pathname)) continue
            if (/^\/media\/[a-f0-9]{24}$/.test(url.pathname)) media.set(url.pathname, source)
            else if (!paths.has(url.pathname)) errors.add(source + ' → ' + url.pathname)
            else if (url.hash) fragments.set(source + ' → ' + url.pathname + url.hash, url)
          }
        } catch {
          errors.add(source + ' · เปิดไม่ได้')
        }
      }
      for (const [label, url] of fragments) {
        if (!targets.get(url.pathname)?.has(decodeURIComponent(url.hash.slice(1)))) errors.add(label)
      }
      for (const [image, source] of media) {
        if (controller.signal.aborted) return
        const res = await fetch(image, {
          method: 'HEAD',
          credentials: 'omit',
          redirect: 'error',
          mode: 'same-origin',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
        }).catch(() => null)
        if (!res?.ok || !res.headers.get('content-type')?.startsWith('image/png')) errors.add(source + ' → ' + image)
      }
      setBroken([...errors])
      message('ตรวจ ' + targets.size + ' หน้า · พบลิงก์ที่ควรตรวจซ้ำ ' + errors.size + ' จุด')
    } catch (e) {
      message(errorMessage(e))
    } finally {
      pending(false)
    }
  }
  return (
    <>
      <h2>ประวัติคะแนน SEO</h2>
      <div className="st-actions">
        <button disabled={busy} className="st-button st-primary" onClick={() => task(true)}>
          บันทึกคะแนนวันนี้
        </button>
        <button disabled={busy || !pages.length} className="st-button" onClick={() => task(false)}>
          ตรวจลิงก์ภายในเว็บ
        </button>
      </div>
      <p className="st-hint">
        เก็บผลล่าสุดของแต่ละวันตาม UTC สูงสุด 3,000 รายการ ตรวจเส้นทางภายในทั้งสองภาษาและจุดข้ามในหน้าเดียวกัน
      </p>
      <p role="status">{status}</p>
      {broken.map((item) => (
        <p key={item}>{item}</p>
      ))}
      <div className="st-languages">
        <button aria-pressed={lang === 'th'} onClick={() => setLang('th')}>
          ไทย
        </button>
        <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
          English
        </button>
      </div>
      <label className="st-field">
        <span>หน้าเว็บ</span>
        <select value={path} onChange={(e) => pick(e.target.value)}>
          {pages.map((p) => (
            <option key={p.path} value={p.path}>
              {localPath(lang, p.path)}
            </option>
          ))}
        </select>
      </label>
      {current && (
        <div className="desk-audit">
          <strong>{current.scores[lang].score}/100</strong>
          <div>{current.scores[lang].issues[0]?.detail ?? 'ข้อความผ่านเกณฑ์ครบแล้ว'}</div>
          <button className="st-button" disabled={busy} onClick={() => repair(current, lang)}>
            แก้ไข SEO หน้านี้
          </button>
        </div>
      )}
      {history.length ? (
        <Chart title="คะแนนที่บันทึกไว้" rows={history.map((r) => [r.date.slice(0, 10), r[lang]])} />
      ) : (
        <p>ยังไม่มีประวัติสำหรับหน้านี้</p>
      )}
      <h2>โอกาสเชื่อมโยงบทความ</h2>
      {offers.map((offer) => {
        const articles = docs.filter((d) => linkedService({ slug: d.slug, serviceSlugs: d.entry.serviceSlugs }, offer))
        return (
          <section className="cc-change" key={offer.slug}>
            <b>{offer.title}</b>
            {!articles.length && <p>ยังไม่มีบทความเชื่อมกับบริการนี้ ลองเขียนคู่มือเริ่มต้น</p>}
            {articles.map((d) => {
              const copy = lang === 'th' ? d.entry.th : d.entry
              const next = articles.find(
                (other) => other.slug !== d.slug && !copy.links.some((l) => l.href === '/journal/' + other.slug),
              )
              return (
                <p key={d.slug}>
                  {copy.title}
                  {next && (
                    <>
                      {' '}
                      → ลองเพิ่มลิงก์ <code>/journal/{next.slug}</code>
                    </>
                  )}
                </p>
              )
            })}
          </section>
        )
      })}
    </>
  )
}
