'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, BookOpenText } from 'lucide-react'
import { DarkModeToggle } from '@/components/ui/dark-mode-toggle'
import { useHydrated } from '@/components/ui/use-hydrated'
import type { Catalog } from '@/lib/studio/catalog'
import { errorMessage, studioAction, StudioError } from '@/lib/studio/client'
import { ServiceOptions, type ServiceChoice } from './ServiceOptions'
import { Access } from './Access'

const Workspace = dynamic(() => import('./Workspace').then(m => m.Workspace), {
  loading: () => <Loading />,
})

function Loading() {
  return <p role="status" className="py-10">กำลังเปิด Studio…<noscript> กรุณาเปิด JavaScript เพื่อใช้ Studio</noscript></p>
}

export function Studio({ site, services }: { site: string; services: ServiceChoice[] }) {
  const ready = useHydrated()
  return <main className="studio">
    <header className="st-top"><div className="st-width st-between">
      <div className="st-wordmark"><BookOpenText size={20} />Portfolio Studio</div>
      <div className="st-actions">
        <a className="st-open" href="/th/journal" target="_blank" rel="noreferrer">ดูบล็อก<ArrowUpRight size={15} /></a>
        <DarkModeToggle locale="th" />
      </div>
    </div></header>
    <div className="st-session">
      {ready ? <Session site={site} services={services} /> : <Loading />}
    </div>
  </main>
}

function Session({ site, services }: { site: string; services: ServiceChoice[] }) {
  const [code, setCode] = useState(() => new URLSearchParams(location.hash.slice(1)).get('activate') || undefined)
  const trusted = location.origin === site || /^http:\/\/(127\.0\.0\.1|localhost):[0-9]+$/.test(location.origin)
  const [checking, setChecking] = useState(!code && trusted)
  const [catalog, setCatalog] = useState<Catalog>()
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(false)
  const expireSession = useCallback(() => {
    setExpired(true)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])
  useEffect(() => {
    if (location.hash) window.history.replaceState(null, '', location.pathname)
    let stopped = false
    if (!code && trusted) {
      studioAction<{ signedIn: boolean; catalog?: Catalog }>({ action: 'session' }).then(data => {
        if (!stopped && data.signedIn) setCatalog(data.catalog)
      }).catch(e => {
        if (!stopped && !(e instanceof StudioError && e.status === 401)) setError(errorMessage(e))
      }).finally(() => { if (!stopped) setChecking(false) })
    }
    function resume(e: PageTransitionEvent) { if (e.persisted) location.reload() }
    window.addEventListener('pageshow', resume)
    return () => { stopped = true; window.removeEventListener('pageshow', resume) }
  }, [code, trusted])

  async function signIn() {
    const data = await studioAction<Catalog>({ action: 'read' })
    setCatalog(data)
    setCode(undefined)
    setError('')
    setExpired(false)
  }
  if (checking) return <Loading />
  if (!trusted || error) return <div className="st-notice" role="alert">
    {error || 'กรุณาเปิด Studio ที่เว็บไซต์หลักของคุณ'} <a className="underline" href={site + '/studio'}>เปิดเว็บหลัก</a>
  </div>
  return <>
    {expired && <p className="st-notice">หมดเวลาใช้งาน เข้าสู่ระบบเพื่อเขียนต่อ ข้อความที่กำลังแก้ไขยังอยู่ในหน้านี้</p>}
    {(!catalog || expired) && <Access code={code} onAccess={signIn} />}
    {catalog && <div hidden={expired}>
      <ServiceOptions value={catalog.site?.published.th.services.offers ?? services}>
        <Workspace site={site} catalog={catalog} update={setCatalog}
        expired={expireSession}
        signedOut={() => { setCatalog(undefined); setExpired(false); window.scrollTo({ top: 0, behavior: 'instant' }) }} />
      </ServiceOptions>
    </div>}
  </>
}
