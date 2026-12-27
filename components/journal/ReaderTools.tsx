'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy, List, Share2 } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { useHydrated } from '@/components/ui/use-hydrated'
import { trackArticle } from '@/components/analytics/events'

export function CopyButton({ locale, text, slug }: { locale: Locale; text?: string; slug: string }) {
  const [state, setState] = useState<'ready' | 'copied' | 'manual'>('ready')
  const [value, setValue] = useState('')
  const th = locale === 'th'
  const isCode = text !== undefined
  const Icon = state === 'copied' ? Check : isCode ? Copy : Share2
  const label = state === 'copied' ? (th ? 'คัดลอกแล้ว' : 'Copied') : isCode
    ? (th ? 'คัดลอกโค้ด' : 'Copy code') : (th ? 'คัดลอกลิงก์' : 'Copy link')
  const ready = useHydrated()
  useEffect(() => {
    if (state !== 'copied') return
    const timer = setTimeout(() => setState('ready'), 2200)
    return () => clearTimeout(timer)
  }, [state])
  if (!ready) return null
  async function copy() {
    const content = text ?? location.origin + location.pathname
    try {
      await navigator.clipboard.writeText(content)
      setState('copied')
      trackArticle(isCode ? 'copy_code' : 'copy_link', slug, locale)
    } catch {
      setValue(content)
      setState('manual')
    }
  }
  return <div className="j-copy">
    <button type="button" onClick={copy}><Icon size={15} /><span aria-live="polite">{label}</span></button>
    {state === 'manual' && <textarea aria-label={label} value={value} readOnly autoFocus
      onFocus={e => e.currentTarget.select()} onBlur={() => setState('ready')} />}
  </div>
}

export type Heading = { id: string; label: string }

export function ReaderTools({ locale, headings, slug }: { locale: Locale; headings: Heading[]; slug: string }) {
  const th = locale === 'th'
  const bar = useRef<HTMLDivElement>(null)
  const details = useRef<HTMLDetailsElement>(null)
  const [active, setActive] = useState(0)
  useEffect(() => {
    const body = document.getElementById('reading')
    if (!body) return
    const sections = headings.map(item => document.getElementById(item.id))
    let frame = 0
    let complete = false
    function update() {
      frame = 0
      const rect = body!.getBoundingClientRect()
      const progress = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.scrollY + rect.bottom - innerHeight)))
      if (bar.current) bar.current.style.transform = 'scaleX(' + progress + ')'
      let current = 0
      sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= 140) current = i })
      setActive(progress === 1 ? headings.length - 1 : current)
      if (!complete && progress >= .9) {
        complete = true
        trackArticle('read_90', slug, locale)
      }
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    request()
    function contact(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest('[data-journal-contact]')) {
        trackArticle('contact', slug, locale)
      }
    }
    body.addEventListener('click', contact)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(request)
    observer?.observe(body)
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      body.removeEventListener('click', contact)
      observer?.disconnect()
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
      cancelAnimationFrame(frame)
    }
  }, [headings, locale, slug])
  const title = th ? 'สารบัญ' : 'On this page'
  const links = <ol>{headings.map(({ id, label }, i) =>
    <li key={id}><a href={'#' + id} aria-current={active === i ? 'location' : undefined}
      onClick={() => { if (details.current) details.current.open = false }}>{label}</a></li>)}</ol>
  return <aside className="j-aside">
    <div className="j-progress" aria-hidden ref={bar} />
    <nav aria-label={title} className="j-desktop-toc">
      <p className="j-nav-title"><List size={18} />{title}</p>
      {links}
    </nav>
    <details className="j-mobile-toc" ref={details}>
      <summary>{title}</summary>
      {links}
    </details>
    <CopyButton slug={slug} locale={locale} />
  </aside>
}
