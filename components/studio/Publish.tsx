import { useState } from 'react'
import { Check, Clipboard, ExternalLink, GitPullRequest, TriangleAlert } from 'lucide-react'
import { studioAction } from '@/lib/studio/client'
import { serialize, type Draft, type validate } from '@/lib/studio/drafts'
import type { Locale } from '@/lib/i18n'

const repository = 'https://github.com/naiplawan/portfolio'

export function Publish({ item, validation, local, fix, success, busy, setBusy }: {
  item: Draft; validation: ReturnType<typeof validate>; local: boolean; fix: (locale?: Locale) => void
  success: (url: string) => void; busy: boolean; setBusy: (value: boolean) => void
}) {
  const { issues, clean } = validation
  const [error, setError] = useState('')
  const [copied, setCopied] = useState<'ready' | 'copied' | 'manual'>('ready')
  const [checked, setChecked] = useState(false)
  const editUrl = item.original ? repository + '/edit/main/content/journal/' + item.slug + '.json' :
    repository + '/new/main?filename=content/journal/' + item.slug + '.json'
  const hidden = clean?.status === 'draft'
  async function submit() {
    if (!clean || !checked || busy) return
    const bytes = new TextEncoder().encode(JSON.stringify({ entry: clean, original: item.original })).length
    if (bytes > 549_000) return setError('บทความยาวเกินกว่าจะส่งตรงได้ ใช้วิธีคัดลอกไปยัง GitHub ด้านล่าง')
    setBusy(true)
    setError('')
    try {
      const result = await studioAction<{ url: string }>({
        action: 'propose', entry: clean, slug: item.slug, original: item.original,
      })
      success(result.url)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'ส่งบทความไม่สำเร็จ')
    } finally { setBusy(false) }
  }

  if (item.review) return <section className="st-review">
    <GitPullRequest size={28} />
    <h2>{item.review.includes('/pull/') ? 'ส่งบทความไปรอตรวจแล้ว' : 'สร้างสาขาแล้ว เปิด Pull Request ต่อที่ GitHub'}</h2>
    <p>ตรวจเนื้อหาใน Preview และดูผล Verify บน GitHub ก่อนกด Merge หลังจากนั้น Vercel จะนำขึ้นเว็บจริง</p>
    <a className="st-button st-primary" href={item.review} target="_blank" rel="noreferrer">ดูการเปลี่ยนแปลงบน GitHub <ExternalLink size={16} /></a>
  </section>

  return <section className="st-review">
    <h2>{clean ? (hidden ? 'ตรวจการซ่อนบทความ' : 'ตรวจครั้งสุดท้าย') : 'ยังมีจุดที่ต้องแก้'}</h2>
    {issues.length > 0 && <ul className="st-issues">{issues.map(({ locale, label }) =>
      <li key={String(locale) + label}><button onClick={() => fix(locale)}>
        <TriangleAlert size={16} /> {locale && <b>{locale.toUpperCase()}</b>}{label}
      </button></li>)}</ul>}
    {clean && <>
      <p className="st-hint"><Check size={16} /> ข้อมูลไทยและอังกฤษครบแล้ว · {item.slug}.json</p>
      <div className="st-snippets">{[clean.th, clean].map((copy, i) => <div key={i}>
        <small>{i === 0 ? '/th' : ''}/journal/{item.slug}</small>
        <h3>{copy.title}</h3><p>{copy.summary}</p>
      </div>)}</div>
      <p>{hidden ? 'หลัง merge บทความจะหายจากเว็บ ผลค้นหาในเว็บ RSS และ sitemap ลิงก์เดิมจะเปิดไม่ได้ ไฟล์ยังอยู่ใน GitHub' :
        'การส่งครั้งนี้จะสร้างข้อเสนอแก้ไฟล์ใน GitHub เมื่อคุณตรวจ Preview และกด Merge แล้ว เว็บจะเผยแพร่ทั้งสองภาษาพร้อมกัน'}</p>
      <p className="st-hint">คลัง GitHub เป็นสาธารณะ อย่าใส่ข้อมูลส่วนตัวของผู้อื่นหรือรหัสลับลงในบทความ</p>
      {local && <>
        <label className="st-check"><input type="checkbox" checked={checked} disabled={busy} onChange={e => setChecked(e.target.checked)} />ยืนยันว่าพร้อมส่งไฟล์นี้ไปยัง GitHub สาธารณะ</label>
        <button className="st-button st-primary" onClick={submit} disabled={!checked || busy}>
          <GitPullRequest size={17} />{busy ? 'กำลังส่ง…' : 'สร้าง Pull Request'}
        </button>
        {error && <p className="st-error" role="alert">{error}</p>}
      </>}
      <details className="st-extra" open={!local || Boolean(error)}>
        <summary>{local ? 'ส่งผ่านเว็บ GitHub ด้วยตนเอง' : 'ส่งผ่านบัญชี GitHub ของเจ้าของเว็บ'}</summary>
        <ol>
          <li>คัดลอกไฟล์บทความที่ตรวจแล้ว</li>
          <li>เปิด GitHub และลงชื่อเข้าใช้บัญชีที่มีสิทธิ์แก้คลังนี้ {item.original ? 'เลือกเนื้อหาเดิมทั้งหมดแล้ววางเนื้อหาใหม่แทน' : 'วางเนื้อหาลงในไฟล์ที่เตรียมชื่อไว้'}</li>
          <li>กด Commit changes เลือกสร้างสาขาใหม่ แล้วเปิด Pull Request ตรวจ Preview และรอ Verify ผ่านก่อน Merge</li>
        </ol>
        <div className="st-actions">
          <button className="st-button" onClick={async () => {
            try { await navigator.clipboard.writeText(serialize(clean)); setCopied('copied') } catch { setCopied('manual') }
          }}><Clipboard size={16} />{copied === 'copied' ? 'คัดลอกแล้ว' : '1. คัดลอก JSON'}</button>
          <a className="st-button st-primary" href={editUrl} target="_blank" rel="noreferrer">2. เปิด GitHub <ExternalLink size={16} /></a>
        </div>
        {copied === 'manual' && <textarea className="st-json" aria-label="ไฟล์ JSON" rows={7} readOnly
          value={serialize(clean)} autoFocus onFocus={e => e.currentTarget.select()} />}
        <p className="st-hint">ถ้าใช้เครื่องพัฒนา เปิดด้วย <code>pnpm studio</code> เพื่อสร้าง PR จากหน้านี้ได้โดยตรง</p>
      </details>
    </>}
  </section>
}
