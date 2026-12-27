import { useState, type FormEvent } from 'react'
import { ArrowUpRight, ShieldCheck } from 'lucide-react'
import { errorMessage, studioAction } from '@/lib/studio/client'
import { verificationValue, type Verification } from '@/lib/studio/verification'

type Props = {
  site: string
  current?: Verification
  update: (values: Verification) => void
}

function SearchSetup({ current, update }: Omit<Props, 'site'>) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const data = new FormData(form)
    const password = form.querySelector<HTMLInputElement>('[name=current]')
    const google = verificationValue('google', String(data.get('google')))
    const bing = verificationValue('bing', String(data.get('bing')))
    if (google === null || bing === null) {
      setError('ตรวจแท็ก ' + (google === null ? 'Google' : 'Bing') + ' อีกครั้ง ใช้แท็กที่ได้จากบริการนั้น หรือคัดลอกเฉพาะค่า content')
      return
    }
    if ((current?.google || '') === google && (current?.bing || '') === bing) return setError('ยังไม่มีการเปลี่ยนแปลง')
    if (!confirm('ยืนยันว่ารหัสเป็นของบัญชีคุณเอง? การเพิ่มแท็กอาจให้สิทธิ์เจ้าของในบริการค้นหา การลบรหัสอาจทำให้เสียสิทธิ์เดิม')) return
    setError('')
    setPending(true)
    try {
      const result = await studioAction<Verification>({
        action: 'verifySite', current: String(data.get('current')), google, bing, revision: current?.revision ?? null,
      })
      update(result)
    } catch (err) { setError(errorMessage(err)) }
    finally {
      if (password) password.value = ''
      setPending(false)
    }
  }

  return <form className="st-proofs" onSubmit={save}>
    <p className="st-hint">ใช้รหัสของบัญชีคุณเองเท่านั้น รหัสที่บันทึกจะแสดงในโค้ดหน้าแรก เว้นช่องว่างเพื่อลบรหัสที่เคยบันทึกใน Studio</p>
    <fieldset disabled={pending}>
      {(['google', 'bing'] as const).map(key => <label className="st-field" key={key}>
        <span>{key === 'google' ? 'Google Search Console' : 'Bing Webmaster Tools'}</span>
        <input name={key} defaultValue={current?.[key]} autoComplete="off" autoCapitalize="none"
          spellCheck={false} maxLength={350} placeholder="วาง HTML tag หรือค่า content" />
      </label>)}
      <input type="text" name="username" value="owner" readOnly hidden autoComplete="username" />
      <label className="st-field"><span>ยืนยันรหัสผ่าน Studio</span>
        <input type="password" name="current" autoComplete="current-password" required maxLength={256} />
      </label>
      {error && <p className="st-error" role="alert">{error}</p>}
      <button type="submit" className="st-button st-primary"><ShieldCheck size={17} aria-hidden />
        {pending ? 'กำลังบันทึก…' : 'บันทึกแท็กยืนยันเว็บไซต์'}</button>
    </fieldset>
  </form>
}

export function Insights({ site, current, update }: Props) {
  const [saved, setSaved] = useState(false)
  return <>
    <section className="st-insights" aria-label="เครื่องมือวัดผล">
    {[
      ['Vercel Analytics', 'ดูจำนวนเข้าชมและเว็บต้นทาง กรองเส้นทาง /journal และ /th/journal', 'https://vercel.com/naiplawans/portfolio-page/analytics'],
      ['Google Search Console', 'ตรวจการทำดัชนี คำค้น และการแสดงผลจาก AI สำหรับเว็บไซต์ที่ยืนยันสิทธิ์แล้ว', 'https://search.google.com/search-console'],
      ['Bing Webmaster Tools', 'ดู AI Performance สำหรับ URL ที่ถูกอ้างอิงในบริการที่รองรับ เมื่อมีข้อมูลเพียงพอ', 'https://www.bing.com/webmasters/'],
    ].map(([name, body, link]) => <a key={name} href={link} target="_blank" rel="noreferrer">
      <b>{name} <ArrowUpRight size={16} /></b><p>{body}</p>
    </a>)}
    </section>
    <details className="st-setup">
      <summary>ตั้งค่าการค้นหาและส่งแผนผังเว็บไซต์</summary>
      <ol>
        <li>ใช้บัญชีเจ้าของเว็บไซต์เพิ่ม <a href={site} target="_blank" rel="noreferrer">{site}</a> ใน Search Console แบบ URL prefix และใน Bing Webmaster Tools</li>
        <li>เลือกวิธี HTML tag วางแท็กที่ได้ลงในช่องของบริการนั้นแล้วบันทึก ใส่ทีละบริการได้</li>
        <li>กลับไปที่บริการค้นหาแล้วกดยืนยัน เก็บแท็กไว้หลังจากยืนยันสำเร็จ</li>
        <li>ส่ง <a href={site + '/sitemap.xml'} target="_blank" rel="noreferrer">{site}/sitemap.xml</a> ในหัวข้อ Sitemaps ของแต่ละบริการ</li>
      </ol>
      <SearchSetup key={current?.revision || 'new'} current={current} update={values => { update(values); setSaved(true) }} />
      {saved && <p className="st-notice" role="status">บันทึกการตั้งค่าหน้าแรกแล้ว ตรวจสถานะการยืนยันในบัญชี Google หรือ Bing</p>}
      <p className="st-hint">เมื่อเผยแพร่ แก้ไข หรือซ่อนบทความ ระบบจะแจ้ง URL สาธารณะผ่าน IndexNow แต่ละบริการตัดสินใจว่าจะจัดทำดัชนีเมื่อใด</p>
      <p>เมื่อมีข้อมูล ลองเทียบหน้าที่มีคนอ่านกับหน้าในรายงาน <a href="https://support.google.com/webmasters/answer/16984139" target="_blank" rel="noreferrer">Generative AI ของ Google</a> และ <a href="https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/" target="_blank" rel="noreferrer">AI Performance ของ Bing</a> ทั้งสองบริการครอบคลุมเฉพาะระบบที่รายงานระบุ</p>
    </details>
  </>
}
