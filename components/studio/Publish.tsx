import { ArrowRight, Check, EyeOff, Globe, TriangleAlert } from 'lucide-react'
import { journalSource } from '@/lib/studio/preview'
import { displayCopy } from '@/lib/sharing'
import { ReviewScore } from './SeoScore'
import { SharePreview } from './SharePreview'
import { useServices } from './ServiceOptions'
import type { Locale } from '@/lib/i18n'
import type { Entry } from '@/lib/journal/model'
import type { Draft, validate } from '@/lib/studio/drafts'

type Props = {
  item: Draft
  validation: ReturnType<typeof validate>
  fix: (locale?: Locale) => void
  sharing: (locale: Locale) => void
  submit: (entry: Entry) => void
  pending: boolean
  publishing: boolean
}

function content(entry: Entry) {
  return JSON.stringify(entry, (key, value) => key === 'sharing' ? undefined : value)
}

export function Publish({ item, validation, fix, sharing, submit, pending, publishing }: Props) {
  const { issues, clean, notes } = validation
  const { selected } = useServices(item)
  const hidden = clean?.status === 'draft'
  const visible = item.original?.status === 'published'
  const editingSeo = item.original && clean &&
    (JSON.stringify(item.original.sharing) !== JSON.stringify(clean.sharing) ||
      JSON.stringify(item.original.th.sharing) !== JSON.stringify(clean.th.sharing))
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
        <ul>{notes.map(({ locale, label, sharing: seo }) => <li key={locale + label}>
          <button className="st-text" onClick={() => seo ? sharing(locale) : fix(locale)}><span>{locale.toUpperCase()}</span> {label}</button>
        </li>)}</ul>
      </div>}
      {editingSeo && item.original && visible && !hidden && (
        content(item.original) === content(clean)
          ? <p className="st-hint">แก้เฉพาะ SEO และภาพแชร์ เนื้อหาบทความยังเหมือนเดิม</p>
          : <div className="st-tips">
              <p>ร่างนี้มีการแก้บทความด้วย การอัปเดตจะเผยแพร่ทั้งบทความและข้อมูล SEO ในครั้งเดียว</p>
              <button className="st-text" disabled={pending} onClick={() => fix()}>ตรวจเนื้อหาบทความ</button>
            </div>
      )}
      <h3>ผลค้นหาและภาพแชร์</h3>
      <div className="st-share-review">{(['th', 'en'] as const).map(locale => {
        const copy = locale === 'th' ? clean.th : clean
        const base = journalSource({ ...item, entry: clean }, locale)
        return <div key={locale}>
          <button className="st-text" disabled={pending} onClick={() => sharing(locale)}>แก้ไข SEO · {locale === 'th' ? 'ภาษาไทย' : 'English'}</button>
          <ReviewScore path={base.path} locale={locale} text={displayCopy(base, copy.sharing)} published={visible} />
          <SharePreview base={base} locale={locale} value={copy.sharing} />
          <details className="st-extra" lang={locale}><summary>{locale === 'th' ? 'คำตอบสั้น' : 'Short answer'}</summary><p>{copy.answer}</p></details>
        </div>
      })}</div>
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
