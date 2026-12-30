'use client'

import { useState, useEffect, type FormEvent } from 'react'
import type { Settings } from '@/lib/studio/control'

export function RequestForm({ th, prices, version }: { th: boolean; version: string } & Pick<Settings, 'prices'>) {
  const [selected, set] = useState<number[]>([])
  const [slots, available] = useState<Settings['slots']>([])
  const [busy, pending] = useState(false)
  const [status, show] = useState('')
  const [sent, success] = useState(false)
  useEffect(() => {
    const task = new AbortController()
    fetch('/api/enquiries', { credentials: 'omit', cache: 'no-store', signal: task.signal })
      .then(async (r) => {
        if (r.ok) available(await r.json())
      })
      .catch(() => {})
    return () => task.abort()
  }, [])
  const t = (thai: string, en: string) => (th ? thai : en)
  const amount = selected.reduce((sum, i) => sum + prices[i].baht, 0)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = new FormData(e.currentTarget)
    const data = {
      name: form.get('name'),
      email: form.get('email'),
      message: form.get('message'),
      website: form.get('website'),
      prices: version,
      minutes: slots.find((s) => s.time === form.get('slot'))?.minutes ?? 0,
      services: selected,
      slot: form.get('slot') || null,
      consent: form.has('consent'),
    }
    pending(true)
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        credentials: 'omit',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json', 'X-Journal-Studio': '1' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        show(
          res.status === 429
            ? t('กรุณารอสักครู่ก่อนส่งอีกครั้ง', 'Please wait before trying again.')
            : t('ส่งไม่ได้ กรุณาโหลดหน้าใหม่เพื่อตรวจเวลานัด', 'Please reload and check the available times.'),
        )
        return
      }
      success(true)
      show(t('รับคำขอแล้ว รออีเมลยืนยันจากเจ้าของเว็บไซต์', 'Request received. Please wait for email confirmation.'))
      window.gtag?.('event', 'generate_lead', { currency: 'THB', value: amount })
    } catch {
      show(t('เชื่อมต่อไม่ได้ โปรดลองอีกครั้ง', 'Connection failed. Please retry.'))
    } finally {
      pending(false)
    }
  }
  return (
    <section id="request" className="mt-12 max-w-2xl border-y py-8">
      <h2 className="text-2xl font-semibold">{t('ประเมินราคาและขอนัดคุย', 'Estimate a project and request a call')}</h2>
      {!sent && (
        <form onSubmit={submit} className="mt-6 grid gap-5">
          {!!prices.length && (
            <fieldset>
              <legend>{t('เลือกงานที่สนใจ', 'Select services')}</legend>
              {prices.map((item, i) => (
                <label className="flex min-h-11 items-center gap-3 border-b" key={i}>
                  <input
                    type="checkbox"
                    checked={selected.includes(i)}
                    onChange={(e) => set(e.target.checked ? [...selected, i] : selected.filter((j) => j !== i))}
                  />
                  {th ? item.th : item.en}
                  <span className="ml-auto font-mono">฿{item.baht.toLocaleString('en-US')}</span>
                </label>
              ))}
              <output className="mt-4 block text-xl text-accent">
                {t('ยอดประมาณการ', 'Estimated total')} ฿{amount.toLocaleString('en-US')}
              </output>
            </fieldset>
          )}
          <label>
            {t('เวลาที่สะดวก (เวลาไทย)', 'Preferred time (Bangkok)')}
            <select name="slot" className="mt-1 w-full rounded border bg-background p-3">
              <option value="">{t('นัดทางอีเมล', 'Arrange by email')}</option>
              {slots
                .slice()
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((s) => (
                  <option key={s.time} value={s.time}>
                    {new Date(s.time).toLocaleString(th ? 'th-TH' : 'en-GB', {
                      timeZone: 'Asia/Bangkok',
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    · {s.minutes} min
                  </option>
                ))}
            </select>
          </label>
          <label>
            {t('ชื่อ', 'Name')}
            <input
              className="mt-1 block w-full rounded border bg-background p-3"
              name="name"
              autoComplete="name"
              required
              maxLength={100}
            />
          </label>
          <label>
            {t('อีเมล', 'Email')}
            <input
              className="mt-1 block w-full rounded border bg-background p-3"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </label>
          <label>
            {t('รายละเอียดงาน', 'Project details')}
            <textarea
              className="mt-1 block w-full rounded border bg-background p-3"
              name="message"
              required
              minLength={5}
              maxLength={1600}
              rows={4}
            />
          </label>
          <input hidden name="website" autoComplete="off" tabIndex={-1} />
          <label className="flex items-start gap-3">
            <input className="mt-1.5" required type="checkbox" name="consent" />
            {t(
              'ยินยอมให้เจ้าของเว็บไซต์เก็บข้อมูลนี้เพื่อติดต่อเรื่องงานและการนัดหมาย ขอให้ลบได้ทางหน้าติดต่อ',
              'I agree to storage of these details for my enquiry and booking. I can request deletion via Contact.',
            )}
          </label>
          <button disabled={busy} className="primary-link w-fit">
            {t('ส่งคำขอ', 'Submit request')}
          </button>
        </form>
      )}
      <p role="status" className="mt-3">
        {status}
      </p>
    </section>
  )
}
