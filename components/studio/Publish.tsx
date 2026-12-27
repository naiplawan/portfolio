import { ArrowRight, Check, EyeOff, Globe, TriangleAlert } from 'lucide-react'
import { pageTitle } from '@/lib/page-title'
import { useServices } from './ServiceOptions'
import type { Locale } from '@/lib/i18n'
import type { Entry } from '@/lib/journal/model'
import type { Draft, validate } from '@/lib/studio/drafts'

type Props = {
  item: Draft
  validation: ReturnType<typeof validate>
  fix: (locale?: Locale) => void
  submit: (entry: Entry) => void
  pending: boolean
  publishing: boolean
}

export function Publish({ item, validation, fix, submit, pending, publishing }: Props) {
  const { issues, clean, notes } = validation
  const { selected } = useServices(item)
  const hidden = clean?.status === 'draft'
  const visible = item.original?.status === 'published'
  const action = hidden ? (visible ? 'บันทึกและซ่อนบทความ' : 'บันทึกฉบับที่ซ่อน') :
    visible ? 'อัปเดตบทความ' : 'เผยแพร่ทั้งสองภาษา'
  return <section className="st-review">
    <h2>{clean ? 'ตรวจครั้งสุดท้าย' : 'ยังมีจุดที่ต้องแก้'}</h2>
    {issues.length > 0 && <ul className="st-issues">{issues.map(({ locale, label }) =>
      <li key={String(locale) + label}><button onClick={() => fix(locale)}>
        <TriangleAlert size={16} /> {locale && <b>{locale.toUpperCase()}</b>}{label}
      </button></li>)}</ul>}
    {clean && <>
      <p className="st-hint"><Check size={16} /> ข้อมูลภาษาไทยและอังกฤษครบแล้ว</p>
      {notes.length > 0 && <div className="st-tips">
        <h3>จุดที่ควรทบทวนก่อนเผยแพร่</h3>
        <p className="st-hint">เลือกคำแนะนำเพื่อกลับไปแก้ หรือเผยแพร่ได้ถ้าตั้งใจใช้ข้อความนี้</p>
        <ul>{notes.map(({ locale, label }) => <li key={locale + label}>
          <button className="st-text" onClick={() => fix(locale)}><span>{locale.toUpperCase()}</span> {label}</button>
        </li>)}</ul>
      </div>}
      <h3>ชื่อและคำอธิบายสำหรับผลค้นหา</h3>
      <div className="st-snippets">{[clean.th, clean].map((copy, i) => <div key={i} lang={i === 0 ? 'th' : 'en'}>
        <small>{i === 0 ? '/th' : ''}/journal/{item.slug}</small>
        <h4>{pageTitle(copy.title)}</h4><p>{copy.summary}</p>
        <details><summary>{i === 0 ? 'คำตอบสั้น' : 'Short answer'}</summary><p>{copy.answer}</p></details>
      </div>)}</div>
      {!!selected.length && <p>บริการที่เกี่ยวข้อง · {selected.map(item => item.title).join(' · ')}</p>}
      <p>{hidden ? 'บทความที่ซ่อนจะเปิดจากลิงก์เดิมไม่ได้ และจะหายจากผลค้นหาในเว็บ RSS และแผนผังเว็บไซต์ นำกลับมาได้ที่แท็บซ่อน' :
        'เมื่อกดปุ่มด้านล่าง เนื้อหาทั้งสองภาษาจะขึ้นเว็บจริงทันที รวมถึงใน RSS และแผนผังเว็บไซต์'}</p>
      <div className="st-actions">
        <button className="st-button st-primary" onClick={() => submit(clean)} disabled={pending}>
          {hidden ? <EyeOff size={17} /> : <Globe size={17} />}{publishing ? 'กำลังบันทึก…' : action}
        </button>
        <button className="st-button" onClick={() => fix()} disabled={pending}>กลับไปแก้ไข <ArrowRight size={16} /></button>
      </div>
    </>}
  </section>
}
