import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole } from 'lucide-react'
import { Illustration } from '@/components/journal/Illustration'
import { errorMessage, studioAction } from '@/lib/studio/client'

type AccessMode = 'login' | 'activate' | 'changePassword'
type Props = {
  code?: string
  changing?: boolean
  onAccess: () => Promise<void>
  cancel?: () => void
}

function Secret({ label, name, current = false, hint }: {
  label: string; name: string; current?: boolean; hint?: string
}) {
  const [revealed, setRevealed] = useState(false)
  return <div className="st-field">
    <label htmlFor={name}>{label}</label>
    <div className="st-secret">
      <input id={name} type={revealed ? 'text' : 'password'} name={name} required
        autoComplete={current ? 'current-password' : 'new-password'} maxLength={256} />
      <button type="button" className="st-icon" aria-label={(revealed ? 'ซ่อน' : 'แสดง') + label}
        aria-pressed={revealed} onClick={() => setRevealed(v => !v)}>
        {revealed ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
    {hint && <small>{hint}</small>}
  </div>
}

export function Access({ loading, ...props }: Props & { loading?: ReactNode }) {
  return <div className="st-access">
    <div className="st-cover" aria-hidden>
      <Illustration visual="lab" />
      <div className="st-cover-mark"><span>Rachaphol Plookaom</span><span>TH / EN</span></div>
    </div>
    <div className="st-login">{loading ?? <AccessForm {...props} />}</div>
  </div>
}

function AccessForm({ code, onAccess, changing, cancel }: Props) {
  const [mode, setMode] = useState<AccessMode>(changing ? 'changePassword' : code ? 'activate' : 'login')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const login = mode === 'login'
  const title = login ? 'เข้าสู่ Studio' : changing ? 'เปลี่ยนรหัสผ่าน' : 'ตั้งรหัสผ่านครั้งแรก'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    const password = String(data.get('password'))
    const activation = (code || String(data.get('code') || '')).trim()
    if (!login) {
      if (mode === 'activate' && !/^[A-Za-z0-9_-]{43}$/.test(activation)) {
        return setError('ตรวจรหัสเปิดใช้งานในไฟล์ที่ได้รับ')
      }
      if ([...password.normalize('NFC').trim()].length < 15) return setError('กรุณาใช้รหัสผ่านอย่างน้อย 15 ตัวอักษร')
      if (password !== data.get('confirm')) return setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน')
    }
    setError('')
    setPending(true)
    try {
      if (mode === 'activate') await studioAction({ action: mode, code: activation, password })
      else if (mode === 'changePassword') await studioAction({ action: mode, current: String(data.get('current')), password })
      else await studioAction({ action: mode, password })
      await onAccess()
    } catch (e) { setError(errorMessage(e)) }
    finally { setPending(false) }
  }

  return <>
    <span className="st-kicker"><LockKeyhole size={15} /> Portfolio Studio</span>
    <h1>{title}</h1>
    <p>{login ? 'จัดการเว็บไซต์ บทความ และลูกค้า' :
      changing ? 'หลังเปลี่ยนรหัสผ่าน อุปกรณ์อื่นจะออกจากระบบ' :
      'กำหนดรหัสผ่านสำหรับจัดการเว็บไซต์ ใช้รหัสนี้ทุกครั้งที่กลับมา'}</p>
    <form onSubmit={submit} key={mode}>
      <input type="text" name="username" value="owner" readOnly hidden autoComplete="username" />
      {mode === 'activate' && !code && <label className="st-field">รหัสเปิดใช้งาน
        <input required name="code" autoComplete="off" spellCheck={false} autoCapitalize="none" maxLength={50} />
        <small>ดูรหัสในไฟล์ Activate.html ของเจ้าของเว็บไซต์</small>
      </label>}
      {changing && <Secret name="current" label="รหัสผ่านปัจจุบัน" current />}
      <Secret name="password" label={login ? 'รหัสผ่าน' : 'รหัสผ่านใหม่'} current={login}
        hint={login ? undefined : 'ใช้ประโยคหรือรหัสผ่านยาวอย่างน้อย 15 ตัวอักษร'} />
      {!login && <Secret name="confirm" label="ยืนยันรหัสผ่านใหม่" />}
      {error && <p className="st-error" role="alert">{error}</p>}
      <button className="st-button st-primary" disabled={pending}>
        {pending ? 'กำลังตรวจสอบ…' : login ? 'เข้าสู่ระบบ' : 'บันทึกรหัสผ่าน'} <ArrowRight size={18} />
      </button>
    </form>
    <button className="st-text" disabled={pending} onClick={() => {
      if (changing) return cancel?.()
      setMode(login ? 'activate' : 'login')
      setError('')
    }}><KeyRound size={15} />{changing ? 'ยกเลิก' : login ? 'ตั้งรหัสผ่านครั้งแรก' : 'กลับไปเข้าสู่ระบบ'}</button>
  </>
}
