'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, BookOpenText } from 'lucide-react'
import { DarkModeToggle } from '@/components/ui/dark-mode-toggle'
import { useHydrated } from '@/components/ui/use-hydrated'
import type { Catalog } from '@/lib/studio/catalog'
import { errorMessage, studioAction, StudioError } from '@/lib/studio/client'
import type { ServiceChoice } from './ServiceOptions'
import { Access } from './Access'

const loadWorkspace = () => import('./Workspace').then(m => m.Workspace)
const Workspace = dynamic(loadWorkspace, {
  loading: () => <Loading />,
})

function Loading() {
  return <p role="status" className="py-10">กำลังเปิด Studio…<noscript> กรุณาเปิด JavaScript เพื่อใช้ Studio</noscript></p>
}

type Props = { site: string; services: ServiceChoice[]; showCover: boolean }

export function Studio(props: Props) {
  return <main className="studio">
    <header className="st-top"><div className="st-width st-between">
      <div className="st-wordmark"><BookOpenText size={20} />Portfolio Studio</div>
      <div className="st-actions">
        <a className="st-open" href="/th/journal" target="_blank" rel="noreferrer">ดูบล็อก<ArrowUpRight size={15} /></a>
        <DarkModeToggle locale="th" />
      </div>
    </div></header>
    <div className="st-session">
      <Session {...props} />
    </div>
  </main>
}

function Session({ site, services, showCover }: Props) {
  const ready = useHydrated()
  const [code, setCode] = useState(() => typeof window === 'undefined' ? undefined :
    new URLSearchParams(location.hash.slice(1)).get('activate') || undefined)
  const trusted = typeof window !== 'undefined' &&
    (location.origin === site || /^http:\/\/(127\.0\.0\.1|localhost):[0-9]+$/.test(location.origin))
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
      // Warm the module while the API checks a returning visitor's cookie.
      // The signed-in catalog still gates rendering and any data requests.
      if (!showCover) void loadWorkspace().catch(() => undefined)
    }
    function resume(e: PageTransitionEvent) { if (e.persisted) location.reload() }
    window.addEventListener('pageshow', resume)
    return () => { stopped = true; window.removeEventListener('pageshow', resume) }
  }, [code, trusted, showCover])

  async function signIn() {
    const data = await studioAction<Catalog>({ action: 'read' })
    setCatalog(data)
    setCode(undefined)
    setError('')
    setExpired(false)
  }
  const opening = !ready || checking
  if (opening && !showCover) return <Loading />
  if (!opening && (!trusted || error)) return <div className="st-notice" role="alert">
    {error || 'กรุณาเปิด Studio ที่เว็บไซต์หลักของคุณ'} <a className="underline" href={site + '/studio'}>เปิดเว็บหลัก</a>
  </div>
  return <>
    {expired && <p className="st-notice">หมดเวลาใช้งาน เข้าสู่ระบบเพื่อเขียนต่อ ข้อความที่กำลังแก้ไขยังอยู่ในหน้านี้</p>}
    {(!catalog || expired) && <Access code={code} onAccess={signIn} loading={opening ? <Loading /> : undefined} />}
    {catalog && <div hidden={expired}>
      <Workspace site={site} catalog={catalog} services={services} update={setCatalog}
        expired={expireSession}
        signedOut={() => { setCatalog(undefined); setExpired(false); window.scrollTo({ top: 0, behavior: 'instant' }) }} />
    </div>}
  </>
}
