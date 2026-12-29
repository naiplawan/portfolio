import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { useServices } from './ServiceOptions'
import { Illustration } from '@/components/journal/Illustration'
import type { Entry } from '@/lib/journal/model'
import { categoryLabels, coverLabels, demoLabels, languages, section, type Draft, type Translation } from '@/lib/studio/drafts'

type FieldProps = {
  id?: string
  label: string
  value: string
  change: (value: string) => void
  rows?: number
  limit?: number
  hint?: string
  placeholder?: string
  date?: boolean
}

export function Field({ id, label, value, change, rows, limit, hint, placeholder, date }: FieldProps) {
  const hintId = id && hint ? id + '-hint' : undefined
  const props = { id, value, placeholder, 'aria-label': label, 'aria-describedby': hintId, maxLength: limit }
  return <label className="st-field">
    <span>{label}{limit && <small>{value.length} / {limit}</small>}</span>
    {rows ? <textarea {...props} rows={rows} onChange={e => change(e.target.value)} />
      : <input {...props} type={date ? 'date' : 'text'} onChange={e => change(e.target.value)} />}
    {hint && <small id={hintId}>{hint}</small>}
  </label>
}

function Select<T extends string>({ label, value, choices, change }: {
  label: string; value: T; choices: Record<T, string>; change: (key: T) => void
}) {
  return <label className="st-field"><span>{label}</span>
    <select value={value} onChange={e => change(e.target.value as T)}>
      {(Object.keys(choices) as T[]).map(key => <option value={key} key={key}>{choices[key]}</option>)}
    </select>
  </label>
}

export function CopyFields({ data, change }: { data: Translation; change: (part: Partial<Translation>) => void }) {
  const { sections, links } = data
  const part = (i: number, patch: Partial<Translation['sections'][number]>) =>
    change({ sections: sections.map((current, n) => n === i ? { ...current, ...patch } : current) })
  function move(i: number, by: number) {
    const reordered = [...sections]
    reordered.splice(i + by, 0, ...reordered.splice(i, 1))
    change({ sections: reordered })
  }
  return <div className="st-copy-fields">
    <div className="st-title-field"><Field label="ชื่อบทความ" value={data.title} placeholder="ใส่ชื่อเรื่อง" limit={126} rows={2}
      change={title => change({ title })} /></div>
    <Field label="หัวข้อย่อย" value={data.topic} placeholder="เช่น การออกแบบ UX" limit={54} change={topic => change({ topic })} />
    <Field label="คำโปรยและคำอธิบาย SEO" rows={3} limit={200} value={data.summary} change={summary => change({ summary })} />
    <Field label="สรุปสั้น ๆ" rows={4} limit={660} value={data.answer} change={answer => change({ answer })}
      hint="ตอบคำถามหลักให้จบในย่อหน้าแรก ข้อความนี้จะปรากฏใน RSS ด้วย" />
    <details className="st-extra">
      <summary>ผลที่วัดได้บนหน้าแรก (ถ้ามี)<ChevronDown size={17} /></summary>
      <Field label="ตัวเลขและหน่วย" value={data.measurement} limit={36} change={measurement => change({ measurement })} />
      <Field label="เงื่อนไขการวัด" value={data.caption} limit={240} rows={2} change={caption => change({ caption })} />
    </details>
    <h2>เนื้อหาบทความ</h2>
    <p className="st-hint">แต่ละตอนจะปรากฏในสารบัญอัตโนมัติ เว้นบรรทัดว่างเพื่อเริ่มย่อหน้าใหม่</p>
    {sections.map((s, i) => <section className="st-part" aria-label={'ตอนที่ ' + (i + 1)} key={i}>
      <div className="st-between">
        <b>ตอนที่ {String(i + 1).padStart(2, '0')}</b>
        <div className="st-actions">
          <button type="button" className="st-icon" aria-label="ย้ายขึ้น" onClick={() => move(i, -1)} disabled={!i}><ArrowUp size={17} /></button>
          <button type="button" className="st-icon" aria-label="ย้ายลง" onClick={() => move(i, 1)} disabled={i === sections.length - 1}><ArrowDown size={17} /></button>
          <button type="button" className="st-icon" disabled={sections.length === 1} aria-label="ลบตอน"
            onClick={() => { if (confirm('ลบตอนที่ ' + (i+1) + ' พร้อมเนื้อหาและโค้ด?')) change({ sections: sections.filter((_, n) => n !== i) }) }}><Trash2 size={16} /></button>
        </div>
      </div>
      <Field label="หัวข้อตอน" value={s.heading} limit={144} change={heading => part(i, { heading })} />
      <Field label="เนื้อหา" value={s.body} limit={14000} rows={7} change={body => part(i, { body })} />
      <details className="st-extra" open={s.code ? true : undefined}>
        <summary>ตัวอย่างโค้ด{!s.code && ' (ถ้ามี)'}<ChevronDown size={17} /></summary>
        <Select label="ภาษาโค้ด" value={s.language} choices={languages} change={language => part(i, { language })} />
        <div className="st-code"><Field label="โค้ด" value={s.code} limit={12000} rows={7} change={code => part(i, { code })} /></div>
      </details>
    </section>)}
    <button className="st-button" disabled={sections.length >= 36} onClick={() => change({ sections: [...sections, section()] })}><Plus size={17} />เพิ่มตอน</button>
    <h2>ที่มาและบทความแนะนำ</h2>
    <p className="st-hint">ใช้ลิงก์ https:// หรือเส้นทาง เช่น /services ระบบจะเติม /th ให้ลิงก์ภายในเมื่ออ่านภาษาไทย</p>
    {links.map((link, i) => <div key={i} className="st-link-row">
      <Field label="ข้อความลิงก์" limit={140} value={link.label} change={label => change({ links: links.map((l, n) => n === i ? { ...l, label } : l) })} />
      <Field label="ปลายทาง" limit={2048} value={link.href} change={href => change({ links: links.map((l, n) => n === i ? { ...l, href } : l) })} />
      <button className="st-icon" aria-label="ลบลิงก์" onClick={() => change({ links: links.filter((_, n) => n !== i) })}><Trash2 size={17} /></button>
    </div>)}
    <button className="st-button" disabled={links.length >= 12} onClick={() => change({ links: [...links, { label: '', href: '' }] })}><Plus size={17} />เพิ่มลิงก์</button>
  </div>
}

export function Settings({ item, change }: { item: Draft; change: (patch: Partial<Draft>) => void }) {
  const { choices, selected } = useServices(item)
  const { entry } = item
  const update = (patch: Partial<Entry>) => change({ entry: { ...entry, ...patch } })
  return <aside className="st-settings">
    <h2>ตั้งค่าบทความ</h2>
    <Illustration visual={entry.visual} />
    <Select label="ภาพประกอบ" value={entry.visual} choices={coverLabels} change={visual => update({ visual })} />
    <Select label="เดโมโต้ตอบ" value={entry.demo} choices={demoLabels} change={demo => update({ demo })} />
    {item.original ? <p className="st-hint">URL เดิม<br /><strong>/journal/{item.slug}</strong></p> :
      <Field label="ชื่อใน URL" value={item.slug} limit={86} placeholder="my-first-post" change={slug => change({ slug })} hint="ใช้ตัวพิมพ์เล็ก a–z ตัวเลข หรือขีดกลาง" />}
    <Select label="หมวดหมู่" value={entry.category} choices={categoryLabels} change={category => update({ category })} />
    <Field label="แท็ก" value={entry.tags.join(',')} change={s => update({ tags: s.split(',') })} placeholder="React, UX" hint="ใช้จุลภาคคั่น 1–8 แท็ก" />
    <fieldset className="st-relations">
      <legend>บริการที่เกี่ยวข้อง</legend>
      <p className="st-hint">เมื่อเผยแพร่ บทความและหน้าบริการที่เลือกจะลิงก์ถึงกันทั้งสองภาษา</p>
      {choices.map(service => <label className="st-check" key={service.slug}>
        <input type="checkbox" checked={selected.includes(service)} onChange={event => {
          const slugs = selected.map(item => item.slug)
          update({ serviceSlugs: event.target.checked ? [...slugs, service.slug] : slugs.filter(slug => slug !== service.slug) })
        }} />
        {service.title}
      </label>)}
    </fieldset>
    <Field label="วันที่เผยแพร่" date value={entry.date} change={date => update({ date })} hint="วันที่แสดงบนเว็บ กดเผยแพร่แล้วขึ้นเว็บทันที ไม่มีการตั้งเวลาล่วงหน้า" />
    <Field label="วันที่แก้ไข (ถ้ามี)" date value={entry.updated || ''} change={date => update({ updated: date || null })} />
    <label className="st-check"><input type="checkbox" checked={entry.featured} onChange={e => update({ featured: e.target.checked })} />แนะนำบนหน้ารวม</label>
    <small>ถ้าเลือกหลายเรื่อง ระบบจะแนะนำเรื่องล่าสุด</small>
    {item.original && <Select label="สถานะหลังบันทึกบทความ" value={entry.status} choices={{ published: 'เผยแพร่', draft: 'ซ่อนจากเว็บ' }}
      change={status => update({ status })} />}
  </aside>
}
