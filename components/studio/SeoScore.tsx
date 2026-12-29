import { useId, useState } from 'react'
import { ArrowDown, Check, ChevronDown, CircleAlert, RefreshCw, ScanSearch } from 'lucide-react'
import { localPath, type Locale } from '@/lib/i18n'
import type { SearchCopy } from '@/lib/sharing'
import { targets, type SeoField, type SeoPage, type SeoReport } from '@/lib/studio/seo-score'
import { checkSummary } from './usePageChecks'
import { useDirectory, useSeoReport, type ScoreInput } from './useSeo'

export function ScoreMark({ score }: { score: number }) {
  return <span className="st-score" data-score={score}>
    <span><span className="sr-only">คะแนน SEO </span><b>{score}</b><span className="st-score-unit">/100</span></span>
    <span className="st-score-track" aria-hidden="true"><span style={{ width: score + '%' }} /></span>
  </span>
}

export function ScoreGuide() {
  return <div className="st-score-guide">
    <p>Studio ประเมินชื่อและคำอธิบายสำหรับผลค้นหาอย่างละ 50 คะแนน ตัวเลขนี้ใช้ทบทวนข้อความ และไม่ได้บอกอันดับใน Google</p>
    <p>แต่ละช่องได้ 20 คะแนนเมื่อไม่ใช้ข้อความเริ่มต้นทั่วไปและคำอธิบายไม่ซ้ำชื่อหน้า
      15 เมื่อไม่ซ้ำหน้าอื่นที่เผยแพร่ในภาษาเดียวกัน 10 สำหรับความยาว และ 5 เมื่อพบอักษรไทยหรือละตินตามภาษา</p>
    <p>ช่วงแนะนำของ Studio คือชื่อ {targets.title.join('–')} และคำอธิบาย {targets.description.join('–')} ตัวอักษร
      นับสระและวรรณยุกต์ที่ซ้อนกันรวมกับตัวหลัก หากอยู่นอกช่วงเล็กน้อยจะได้ 5 คะแนน
      (ชื่อ 10–75 หรือคำอธิบาย 40–200 ตัวอักษร)</p>
    <p>เมื่อเว้นว่าง Studio ใช้ข้อความเดิมของหน้า ถ้าไม่มีข้อความหรือตัวเลขเลย ช่องนั้นจะได้ 0 คะแนน
      ข้อความและภาพสำหรับแชร์จะตรวจแยกในเว็บจริง</p>
  </div>
}

function ScoreChange({ live, score }: { live?: number; score: number }) {
  const delta = score - (live ?? score)
  return <span className="st-score-comparison">
    {live === undefined ? 'ยังไม่เผยแพร่' : <>เผยแพร่อยู่ {live}/100
      {delta !== 0 && <b>{delta > 0 ? '+' : ''}{delta} คะแนน</b>}</>}
  </span>
}

export function ReviewScore(props: ScoreInput) {
  const { report, live, error, reload } = useSeoReport(props)
  if (!report) return error ? <button className="st-text" onClick={reload}>ลองโหลดคะแนน SEO อีกครั้ง</button> :
    <span className="st-hint">กำลังคำนวณคะแนน SEO…</span>
  return <div className="st-compare-score">
    <span>SEO</span><ScoreMark score={report.score} /><ScoreChange live={live} score={report.score} />
  </div>
}

function Breakdown({ report, focus }: { report: SeoReport; focus: (field: SeoField) => void }) {
  return <div className="st-score-details">
    <ul className="st-score-checks">
      {[...report.issues, ...report.checks.filter(check => check.points === check.max)].map(check => {
        const ok = check.points === check.max
        return <li key={check.label}>
          {ok ? <Check size={17} /> : <CircleAlert size={17} />}
          <div>
            <span>{check.label}</span>
            <p>{check.detail}</p>
            {!ok && <button className="st-text" onClick={() => focus(check.field)}>
              {check.field === 'title' ? 'แก้ชื่อ' : 'แก้คำอธิบาย'}<ArrowDown size={14} />
            </button>}
          </div>
          <span className="st-score-points">{check.points}/{check.max}</span>
        </li>
      })}
    </ul>
    <ScoreGuide />
  </div>
}

function LiveCheck({ row, locale }: { row: SeoPage; locale: Locale }) {
  const { checks } = useDirectory()
  const result = checks.results[localPath(locale, row.path)]
  const { audit, error } = result ?? {}
  const summary = checkSummary(result)
  const [open, setOpen] = useState(summary?.ok === false)
  const id = useId()
  function run() {
    setOpen(true)
    checks.run([row], locale)
  }
  return <div className="st-web-audit">
    <div className="st-between">
      {audit ? <button className="st-text" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <ScanSearch size={17} />เว็บที่เผยแพร่ผ่าน {summary?.text} ข้อ <ChevronDown size={15} />
      </button> : <span className="st-hint">ตรวจ HTML และภาพของฉบับเผยแพร่แยกจากคะแนน</span>}
      {checks.progress ? <button className="st-text" onClick={checks.stop}>
        กำลังตรวจ{checks.progress.total > 1 && ' ' + checks.progress.done + '/' + checks.progress.total} · หยุดตรวจ
      </button> : <button className="st-text" onClick={run}>
        {audit || error ? <RefreshCw size={15} /> : <ScanSearch size={16} />}
        {audit || error ? 'ตรวจอีกครั้ง' : 'ตรวจหน้าเว็บจริง'}
      </button>}
    </div>
    <span role="status" className={error ? 'st-error' : 'sr-only'}>{error ||
      (audit && 'เว็บที่เผยแพร่ผ่าน ' + summary?.text + ' ข้อ')}</span>
    <div id={id} hidden={!open}>
      {audit && <>
        <ul className="st-live-checks">{audit.checks.map(check =>
          <li key={check.label}>
            {check.ok ? <Check size={16} /> : <CircleAlert size={16} />}
            <span><span className="sr-only">{check.ok ? 'ผ่าน ' : 'ควรตรวจ '}</span>{check.label}
              {!check.ok && <small>{check.hint}</small>}</span>
          </li>)}</ul>
        <p className="st-hint">ตรวจ {localPath(locale, row.path)} เมื่อ {new Date(audit.time).toLocaleTimeString('th-TH')}
          {' '}· ผลนี้อิงหน้าเว็บที่เปิดได้ตอนตรวจ ยังไม่ยืนยันว่า Google จัดทำดัชนีแล้ว</p>
      </>}
    </div>
  </div>
}

export function SeoScore({ review, focus, locale, text }: {
  review: ReturnType<typeof useSeoReport>
  focus: (field: SeoField) => void
  locale: Locale
  text: SearchCopy
}) {
  const { row, report, live, image, error, reload } = review
  const [open, setOpen] = useState(false)
  const id = useId()
  if (!report) return error ? <div className="st-actions st-error" role="alert">
    โหลดคะแนน SEO ไม่สำเร็จ <button className="st-text" onClick={reload}>ลองอีกครั้ง</button>
  </div> : <p className="st-hint" role="status">กำลังคำนวณคะแนน SEO…</p>

  const first = report.issues[0]
  const changed = !row || row[locale].title !== text.title || row[locale].description !== text.description
  return <section className="st-seo-panel" aria-label="คะแนน SEO">
    <div className="st-between st-score-heading">
      <div className="st-score-current">
        <div role="status" aria-atomic="true"><ScoreMark score={report.score} /></div>
        <div>
          <h2>คะแนน SEO <span>· {changed ? 'ฉบับที่กำลังแก้' : 'ฉบับเผยแพร่'}</span></h2>
          {changed ? <ScoreChange score={report.score} live={live} /> :
            <p className="st-hint">ประเมินชื่อและคำอธิบายตามเกณฑ์ Studio</p>}
        </div>
      </div>
      <button className="st-button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {open ? 'ซ่อนรายละเอียด' : 'รายละเอียดคะแนน'}<ChevronDown size={15} /></button>
    </div>
    {!open && first && <button className="st-text st-score-tip" onClick={() => focus(first.field)}>
      <CircleAlert size={16} /><span>{first.label} · {first.detail}
        {report.issues.length > 1 && ' · อีก ' + (report.issues.length - 1) + ' จุด'}</span><ArrowDown size={14} />
    </button>}
    <div id={id} hidden={!open}>{open && <Breakdown report={report} focus={focus} />}</div>
    {row && image && <LiveCheck key={row.path + locale} row={row} locale={locale} />}
  </section>
}
