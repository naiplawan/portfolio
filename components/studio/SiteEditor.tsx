import { Monitor, Smartphone, Columns2, PenLine } from 'lucide-react'
import { useLeaveGuard } from './navigationState'
import { SitePreview } from './SitePreview'
import { bangkok, utc } from '@/lib/studio/time'
import { useEffect, useState } from 'react'
import { PROJECT_CATEGORIES, PROJECT_STATUSES, TIMELINE_TYPES } from '@/lib/content/schemas'
import { siteSchema, type Site } from '@/lib/studio/control'
import { errorMessage, privateImage, studioAction } from '@/lib/studio/client'
import type { Catalog } from '@/lib/studio/catalog'
import { ImagePicker, type ImageLibrary } from './ShareImages'

const names: Record<string, string> = {
  contact: 'ช่องทางติดต่อ',
  email: 'อีเมล',
  phone: 'โทรศัพท์',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  home: 'หน้าแรก',
  about: 'เกี่ยวกับฉัน',
  services: 'บริการ',
  faq: 'คำถามที่พบบ่อย',
  booking: 'การนัดหมาย',
  timeline: 'ประสบการณ์',
  projects: 'กรณีศึกษา',
  showcases: 'ผลงานเพิ่มเติม',
  settings: 'รับงานและเอฟเฟกต์',
  lead: 'คำแนะนำตัว',
  detail: 'รายละเอียด',
  headline: 'พาดหัว',
  word: 'ข้อความ',
  accent: 'เน้นสี',
  title: 'ชื่อ',
  aboutParagraphs: 'แนะนำตัว',
  config: 'ข้อมูลสั้น',
  key: 'หัวข้อ',
  value: 'รายละเอียด',
  label: 'ป้ายชื่อ',
  capabilities: 'ทักษะ',
  tools: 'เครื่องมือ',
  evidence: 'ตัวอย่างงาน',
  href: 'ลิงก์',
  link: 'ข้อความลิงก์',
  paragraphs: 'ย่อหน้า',
  question: 'คำถาม',
  answer: 'คำตอบ',
  questions: 'คำถาม',
  summary: 'สรุป',
  offers: 'บริการ',
  description: 'คำอธิบาย',
  heading: 'หัวเรื่อง',
  features: 'คุณสมบัติ',
  process: 'ขั้นตอน',
  deliverable: 'สิ่งส่งมอบ',
  suitableFor: 'เหมาะกับ',
  exampleName: 'ชื่อตัวอย่าง',
  exampleHref: 'ลิงก์ตัวอย่าง',
  brief: 'ข้อมูลที่ต้องเตรียม',
  name: 'ชื่อ',
  th: 'ภาษาไทย',
  en: 'English',
  items: 'รายการ',
  technologies: 'เทคโนโลยี',
  highlights: 'จุดเด่น',
  showOnHome: 'แสดงบนหน้าแรก',
  problemStatement: 'โจทย์',
  solution: 'วิธีแก้',
  caseStudy: 'กรณีศึกษา',
  contribution: 'บทบาท',
  designDecision: 'การออกแบบ',
  outcome: 'ผลลัพธ์',
  screenshotAlt: 'คำบรรยายภาพ',
  screenshotCaption: 'คำอธิบายใต้ภาพ',
  completedYear: 'ปีที่ทำ',
  liveUrl: 'เว็บจริง',
  githubUrl: 'GitHub',
  timeSlots: 'ระยะเวลานัด',
  topics: 'หัวข้อ',
  preparation: 'การเตรียมตัว',
  time: 'เวลา',
  type: 'ประเภท',
  effects: 'เปิดเอฟเฟกต์เลื่อนหน้าและเปลี่ยนหน้า',
  cursor: 'เปิดวงแหวนตามเมาส์',
  secrets: 'เปิดเกมลับ Konami',
  stats: 'เก็บจำนวนเปิดหน้าเว็บแบบรวม 90 วัน (ไม่เก็บชื่อหรือ IP)',
  requests: 'เปิดแบบฟอร์มรับงานในหน้านัดหมาย',
  prices: 'ราคาประเมิน',
  baht: 'ราคา (บาท)',
  slots: 'เวลาที่เปิดรับนัด',
  minutes: 'นาที',
  testimonials: 'รีวิวที่ได้รับอนุญาต',
  url: 'ลิงก์ผลงาน',
  organization: 'องค์กร',
  location: 'สถานที่',
  date: 'เริ่ม (ปี-เดือน)',
  endDate: 'สิ้นสุด (ปี-เดือน)',
  status: 'สถานะ',
  category: 'หมวดหมู่',
}
const templates: Record<string, unknown> = {
  faq: { question: '', answer: '' },
  questions: { question: '', answer: '' },
  prices: { th: '', en: '', baht: 0 },
  testimonials: { name: '', th: '', en: '' },
  slots: { time: '', minutes: 30 },
  showcases: { title: '', en: '', th: '', url: '' },
  paragraphs: '',
  aboutParagraphs: '',
  technologies: '',
  highlights: '',
  features: '',
  brief: '',
  capabilities: { title: '', description: '' },
  topics: { title: '', description: '' },
  preparation: { title: '', description: '' },
  process: { title: '', description: '' },
  config: { key: '', value: '' },
  timeSlots: { time: '', type: '', description: '' },
}
const hidden = new Set([
  'order',
  'githubRepoId',
  'slug',
  'image',
  'notes',
  'id',
  'discriminant',
  'photo',
  'screenshotWidth',
  'screenshotHeight',
  'hash',
])
type Props = { label: string; value: unknown; change: (value: unknown) => void; library: ImageLibrary; path: string }
function Fields({ label, value, change, library, path }: Props) {
  const title = names[label] ?? label
  if (Array.isArray(value)) {
    const add =
      path === 'home.capabilities' ? { name: '', tools: '', evidence: '', href: '', link: '' } : templates[label]
    return (
      <section className="cc-array">
        <h3>
          {title} · {value.length}
        </h3>
        {value.map((item, index) => {
          const update = (v: unknown) => change(value.map((old, i) => (i === index ? v : old)))
          const move = (to: number) => {
            const next = value.slice()
            next.splice(to, 0, ...next.splice(index, 1))
            change(next)
          }
          const actions = (
            <div className="st-actions">
              <button className="st-text" disabled={!index} onClick={() => move(index - 1)}>
                ↑ เลื่อนขึ้น
              </button>
              <button className="st-text" disabled={index === value.length - 1} onClick={() => move(index + 1)}>
                ↓ เลื่อนลง
              </button>
              {add !== undefined && (
                <button
                  className="st-text"
                  onClick={() => {
                    if (confirm('ลบรายการนี้จากฉบับที่กำลังแก้ไข?')) change(value.filter((_, i) => i !== index))
                  }}
                >
                  ลบรายการ
                </button>
              )}
            </div>
          )
          if (typeof item === 'string')
            return (
              <div key={index} className="cc-line">
                <Fields
                  label={title + ' ' + (index + 1)}
                  path={path + '.' + index}
                  value={item}
                  library={library}
                  change={update}
                />
                {actions}
              </div>
            )
          const photo = label === 'showcases' || label === 'projects'
          return (
            <details key={item.slug ?? item.id ?? index} className="cc-details">
              <summary>
                {index + 1} ·{' '}
                {item.title ||
                  item.question ||
                  item.name ||
                  item.word ||
                  item.key ||
                  item.th?.title ||
                  (typeof item.th === 'string' && item.th) ||
                  (label === 'slots' && bangkok(item.time).replace('T', ' ')) ||
                  item.time ||
                  title}
              </summary>
              {actions}
              {photo && (
                <div className="cc-photo">
                  {(item.photo || item.image) && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img alt="" width={260} src={item.photo ? privateImage(item.photo) : item.image} />
                    </>
                  )}
                  <ImagePicker
                    library={library}
                    selected={item.photo ? [item.photo] : []}
                    choose={(id) => update({ ...item, photo: id })}
                  />
                  {item.photo && (
                    <button className="st-text" onClick={() => update({ ...item, photo: undefined })}>
                      คืนภาพเดิม
                    </button>
                  )}
                </div>
              )}
              <Fields path={path + '.' + index} label={label} value={item} library={library} change={update} />
            </details>
          )
        })}
        {add !== undefined && (
          <button className="st-button" onClick={() => change([...value, structuredClone(add)])}>
            + เพิ่ม{title}
          </button>
        )}
      </section>
    )
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (label === 'projects' && !('liveUrl' in record)) {
      return (
        <Fields label={label} value={{ ...record, liveUrl: undefined }} path={path} change={change} library={library} />
      )
    }
    return (
      <>
        {Object.entries(record).map(([key, v]) => {
          if (hidden.has(key) || (key === 'caseStudy' && !(v as { discriminant: boolean }).discriminant)) return null
          const fields = (
            <Fields
              key={key}
              label={key}
              value={v}
              path={path + '.' + key}
              library={library}
              change={(next) => change({ ...record, [key]: next })}
            />
          )
          return v && typeof v === 'object' && !Array.isArray(v) ? (
            <fieldset key={key}>
              <legend>{names[key] ?? key}</legend>
              {fields}
            </fieldset>
          ) : (
            fields
          )
        })}
      </>
    )
  }
  if (typeof value === 'boolean')
    return (
      <label className="cc-switch" data-field={path}>
        <input type="checkbox" checked={value} onChange={(e) => change(e.target.checked)} />
        {title}
      </label>
    )
  const choices =
    label === 'category'
      ? PROJECT_CATEGORIES
      : label === 'status'
        ? PROJECT_STATUSES
        : label === 'type' && path.startsWith('timeline')
          ? TIMELINE_TYPES
          : null
  const time = label === 'time' && path.startsWith('settings.slots.')
  const number = typeof value === 'number'
  const input = String(value ?? '')
  return (
    <label className="st-field" data-field={path}>
      <span>
        {title}
        {time && ' (เวลาไทย)'}
      </span>
      {choices ? (
        <select value={input} onChange={(e) => change(e.target.value)}>
          {choices.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : time || number ? (
        <input
          type={time ? 'datetime-local' : 'number'}
          value={time ? bangkok(input) : input}
          onChange={(e) => change(time ? utc(e.target.value) : Number(e.target.value))}
        />
      ) : (
        <textarea
          rows={['description', 'answer', 'summary', 'problemStatement', 'solution', 'detail'].includes(label) ? 4 : 2}
          value={input}
          onChange={(e) => change(label === 'liveUrl' && !e.target.value ? undefined : e.target.value)}
        />
      )}
    </label>
  )
}

const sections = ['home', 'about', 'services', 'faq', 'booking', 'timeline', 'projects', 'contact', 'settings'] as const
export type Section = (typeof sections)[number]
const preferences = {
  work: { title: 'ราคาและเวลานัด', fields: ['requests', 'prices', 'slots'] },
  display: { title: 'เอฟเฟกต์', fields: ['effects', 'cursor', 'secrets'] },
  extras: { title: 'ผลงานและรีวิว', fields: ['showcases', 'testimonials'] },
  tracking: { title: 'การเก็บสถิติ', fields: ['stats'] },
} as const
type Preference = keyof typeof preferences
export function SiteEditor({
  settings,
  initial,
  catalog,
  library,
  update,
  dirty,
  setDirty,
}: {
  settings: boolean
  initial: Site
  catalog: Catalog
  library: ImageLibrary
  update: (next: Catalog) => void
  dirty: boolean
  setDirty: (dirty: boolean) => void
}) {
  const published = catalog.site?.published ?? initial
  const [site, setSite] = useState(catalog.site?.draft ?? published)
  const [section, pick] = useState<Section>(settings ? 'settings' : 'home')
  const [preference, choose] = useState<Preference>('work')
  const [compare, setCompare] = useState(false)
  const [mode, setMode] = useState<'desktop' | 'mobile' | 'edit'>('desktop')
  const [lang, language] = useState<'th' | 'en'>('th')
  const [status, setStatus] = useState('')
  const [busy, pending] = useState(false)
  const [review, preview] = useState(false)
  useLeaveGuard(dirty, busy)

  function focusField(path: string) {
    const field = document.querySelector<HTMLElement>('[data-field="' + path + '"]')
    if (!field) return
    let parent = field.parentElement
    while (parent) {
      if (parent instanceof HTMLDetailsElement) parent.open = true
      parent = parent.parentElement
    }
    field.querySelector<HTMLElement>('input,textarea,select')?.focus({ preventScroll: true })
    field.scrollIntoView({ block: 'center', behavior: 'instant' })
  }
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    if (dirty) window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  async function discard() {
    if (!catalog.site?.draft || !confirm('ลบร่างเว็บไซต์ทุกหมวดและคืนฉบับที่เผยแพร่?')) return
    pending(true)
    try {
      const next = await studioAction<Catalog>({ action: 'discardSite', revision: catalog.site.revision })
      update(next)
      setSite(next.site!.published)
      setDirty(false)
      setStatus('ลบร่างเว็บไซต์แล้ว')
    } catch (e) {
      setStatus(errorMessage(e))
    } finally {
      pending(false)
    }
  }
  const shared = section === 'timeline' || section === 'projects' || section === 'contact' || section === 'settings'
  function change(next: Site) {
    setSite(next)
    setDirty(true)
    setStatus('')
    preview(false)
  }
  async function save(publish: boolean) {
    const parsed = siteSchema.safeParse(site)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      const [first, ...rest] = issue.path
      const localized = first === 'th' || first === 'en'
      const field = localized ? rest : issue.path
      if (localized) language(first)
      if (field[0] === 'settings') {
        const group = (Object.keys(preferences) as Preference[]).find((k) =>
          preferences[k].fields.some((name) => name === field[1]),
        )
        if (group) choose(group)
      }
      pick(field[0] as Section)
      setCompare(false)
      requestAnimationFrame(() => focusField(field.join('.')))
      setStatus(
        'ตรวจข้อมูล ' +
          issue.path.map((p) => (typeof p === 'number' ? p + 1 : (names[String(p)] ?? p))).join(' / ') +
          ' · ' +
          issue.message,
      )
      return
    }
    if (publish && !review) {
      preview(true)
      window.scrollTo(0, 0)
      return
    }
    pending(true)
    try {
      const next = await studioAction<Catalog>({
        action: publish ? 'sitePublish' : 'siteDraft',
        site: parsed.data,
        revision: catalog.site?.revision ?? null,
      })
      update(next)
      setSite(parsed.data)
      setDirty(false)
      preview(false)
      setStatus(publish ? 'เผยแพร่ข้อมูลเว็บไซต์แล้ว' : 'บันทึกร่างเว็บไซต์แล้ว')
    } catch (e) {
      setStatus(errorMessage(e))
    } finally {
      pending(false)
    }
  }
  function form(locale: 'th' | 'en') {
    if (section === 'settings')
      return preferences[preference].fields.map((key) => (
        <Fields
          key={key}
          path={'settings.' + key}
          value={site.settings[key]}
          library={library}
          label={key}
          change={(value) => change({ ...site, settings: { ...site.settings, [key]: value } })}
        />
      ))
    if (section === 'timeline' || section === 'projects' || section === 'contact') {
      return (
        <Fields
          label={section}
          path={section}
          library={library}
          value={site[section]}
          change={(value) => change({ ...site, [section]: value })}
        />
      )
    }
    return (
      <Fields
        label={section}
        path={section}
        library={library}
        value={site[locale][section]}
        change={(value) => change({ ...site, [locale]: { ...site[locale], [section]: value } })}
      />
    )
  }
  const comparing = !shared && compare
  const withPreview = !comparing && mode !== 'edit' && section !== 'settings'
  return (
    <div>
      <div className="cc-save st-between">
        <span role="status">
          {status || (dirty ? 'ยังไม่ได้บันทึก' : catalog.site?.draft ? 'ฉบับร่าง' : 'ฉบับเผยแพร่')}
        </span>
        <div className="st-actions">
          <button disabled={busy || !dirty} className="st-button" onClick={() => save(false)}>
            บันทึกร่างเว็บไซต์
          </button>
          <button
            disabled={busy || JSON.stringify(site) === JSON.stringify(published)}
            className="st-button st-primary"
            onClick={() => save(true)}
          >
            {review ? 'ยืนยันเผยแพร่ทั้งเว็บไซต์' : 'ตรวจการเปลี่ยนแปลง'}
          </button>
        </div>
      </div>
      {review ? (
        <section>
          <h2>ข้อมูลที่จะเผยแพร่ทั้งสองภาษา</h2>
          <button className="st-text" onClick={() => preview(false)}>
            กลับไปแก้ไข
          </button>
          <Changes before={published} after={site} path="" />
        </section>
      ) : (
        <fieldset disabled={busy}>
          <div className="st-actions cc-tools">
            {settings
              ? (Object.keys(preferences) as Preference[]).map((key) => (
                  <button key={key} className="st-button" aria-pressed={key === preference} onClick={() => choose(key)}>
                    {preferences[key].title}
                  </button>
                ))
              : sections
                  .filter((key) => key !== 'settings')
                  .map((key) => (
                    <button key={key} className="st-button" aria-pressed={section === key} onClick={() => pick(key)}>
                      {names[key]}
                    </button>
                  ))}
          </div>
          {section !== 'settings' && (
            <div className="st-between">
              <div className="st-languages">
                {(['th', 'en'] as const).map((l) => (
                  <button
                    key={l}
                    aria-pressed={!comparing && l === lang}
                    onClick={() => {
                      language(l)
                      setCompare(false)
                    }}
                  >
                    {names[l]}
                  </button>
                ))}
                {!shared && (
                  <button aria-pressed={comparing} onClick={() => setCompare(!compare)}>
                    <Columns2 size={16} />
                    เทียบ TH / EN
                  </button>
                )}
              </div>
              <div className="st-languages" role="group" aria-label="มุมมองตัวแก้ไข">
                {(
                  [
                    ['desktop', 'เดสก์ท็อป', Monitor],
                    ['mobile', 'มือถือ', Smartphone],
                    ['edit', 'แก้ไข', PenLine],
                  ] as const
                ).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    aria-pressed={!comparing && mode === key}
                    onClick={() => {
                      setCompare(false)
                      setMode(key)
                    }}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {section === 'contact' && (
            <p className="st-hint">
              กรอกเบอร์โทรพร้อมรหัสประเทศ เช่น +66 และใช้ URL เต็มสำหรับโซเชียล ตรวจอีเมลใน FAQ และผู้รับ EmailJS
              แยกต่างหาก
            </p>
          )}
          {settings && (
            <p className="st-hint">
              {
                {
                  work: 'ตั้งราคาเป็นบาทและเวลานัดตามเวลาไทย เปิดรับงานเพื่อแสดงฟอร์มในหน้านัดหมาย',
                  display: 'การแสดงผลจะปรับตามการตั้งค่าลดการเคลื่อนไหวของผู้ชม',
                  extras: 'เพิ่มเฉพาะรีวิวที่ได้รับอนุญาตให้เผยแพร่',
                  tracking: 'ดูจำนวนเปิดหน้าแยกตามวันและแหล่งที่มาในเมนูสถิติ',
                }[preference]
              }
            </p>
          )}
          <div key={section} className={comparing ? 'desk-compare' : withPreview ? 'desk-visual' : 'desk-single'}>
            {withPreview && (
              <div className="desk-stage">
                <p className="st-hint">เลือกข้อความในตัวอย่างเพื่อแก้ไข</p>
                <SitePreview
                  site={site}
                  locale={lang}
                  section={section}
                  mobile={mode === 'mobile'}
                  select={focusField}
                />
              </div>
            )}
            {comparing ? (
              (['th', 'en'] as const).map((l) => (
                <section className="desk-form" key={l} aria-label={names[l]}>
                  <h2>{names[l]}</h2>
                  {form(l)}
                </section>
              ))
            ) : (
              <section className="desk-form">
                <h2>{settings ? preferences[preference].title : names[section]}</h2>
                {form(lang)}
              </section>
            )}
          </div>
          <div className="st-actions">
            <button
              className="st-text"
              onClick={() => {
                if (confirm('นำฉบับเผยแพร่กลับมาในตัวแก้ไข?')) change(published)
              }}
            >
              โหลดฉบับเผยแพร่
            </button>
            {catalog.site?.draft && (
              <button className="st-text" onClick={discard}>
                ลบร่างเว็บไซต์
              </button>
            )}
            {catalog.site?.previous && (
              <button
                className="st-text"
                onClick={() => {
                  if (confirm('เรียกฉบับก่อนหน้ากลับมาให้ตรวจทาน?')) change(catalog.site!.previous!)
                }}
              >
                เรียกฉบับก่อนหน้า
              </button>
            )}
          </div>
        </fieldset>
      )}
    </div>
  )
}

function Changes({ before, after, path }: { before: unknown; after: unknown; path: string }) {
  if (JSON.stringify(before) === JSON.stringify(after)) return null
  if (after && typeof after === 'object' && before && typeof before === 'object') {
    return (
      <>
        {[...new Set([...Object.keys(before), ...Object.keys(after)])].map((key) => (
          <Changes
            key={key}
            before={Reflect.get(before, key)}
            after={Reflect.get(after, key)}
            path={path + ' / ' + (names[key] ?? key)}
          />
        ))}
      </>
    )
  }
  return (
    <div className="cc-change">
      <b>{path.slice(3)}</b>
      <p>
        <del>{JSON.stringify(before) ?? '—'}</del>
      </p>
      <p>{JSON.stringify(after) ?? '—'}</p>
    </div>
  )
}
