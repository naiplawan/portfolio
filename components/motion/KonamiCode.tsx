'use client'

import type { Locale } from '@/lib/i18n'
import { useEffect, useState } from 'react'

const SEQUENCE = [
  'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
  'b', 'a',
]

/** ↑↑↓↓←→←→BA: an instant, non-blocking status message. */
export function KonamiCode({ locale = 'en' }: { locale?: Locale }) {
  const [active, setActive] = useState(false)

  useEffect(() => {
    let position = 0

    const onKey = (event: KeyboardEvent) => {
      const { target } = event
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      position = key === SEQUENCE[position] ? position + 1 : key === SEQUENCE[0] ? 1 : 0
      if (position === SEQUENCE.length) {
        position = 0
        setActive(true)
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!active) return undefined

    const timer = window.setTimeout(() => setActive(false), 4000)
    return () => window.clearTimeout(timer)
  }, [active])

  if (!active) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
      <div role="status" className="pixel-border bg-background px-5 py-3 text-foreground">
        <p className="pixel-label">{locale === 'th' ? 'รับโค้ดแล้ว · เพิ่ม 30 ชีวิต' : 'Cheat code accepted · +30 lives'}</p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">{locale === 'th' ? 'เปิดโหมดนักชีววิทยาแล้ว' : 'sudo mode: biologist vision enabled'}</p>
      </div>
    </div>
  )
}
