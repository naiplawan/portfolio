'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

export function SiteEffects({ cursor, effects }: { cursor: boolean; effects: boolean }) {
  const path = usePathname()
  const previous = useRef(path)
  const ring = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const changed = previous.current !== path
    previous.current = path
    if (!changed || !effects || !matchMedia('(prefers-reduced-motion:no-preference)').matches) return
    const enter = document.querySelector('main')?.animate(
      [
        { opacity: 0.5, transform: 'translateY(12px)', clipPath: 'inset(0 1% 0 1%)' },
        { opacity: 1, transform: 'translateY(0)', clipPath: 'inset(0)' },
      ],
      { duration: 330, easing: 'cubic-bezier(.2,.8,.2,1)' },
    )
    return () => enter?.cancel()
  }, [effects, path])
  useEffect(() => {
    const element = ring.current
    if (!element || !cursor) return
    const enabled = matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)')
    const hide = () => {
      element.hidden = true
    }
    function move(event: PointerEvent) {
      if (!element || !enabled.matches || event.pointerType !== 'mouse') return hide()
      element.hidden = false
      const interactive = (event.target as Element).closest('a,button,summary')
      element.style.transform =
        'translate3d(' +
        event.clientX +
        'px,' +
        event.clientY +
        'px,0) translate(-50%,-50%) scale(' +
        (interactive ? 1.5 : 1) +
        ')'
    }
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerleave', hide)
    enabled.addEventListener('change', hide)
    return () => {
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', hide)
      enabled.removeEventListener('change', hide)
    }
  }, [cursor])
  return (
    <div
      hidden
      aria-hidden
      ref={ring}
      className="pointer-events-none fixed left-0 top-0 z-50 size-7 rounded-full border border-accent opacity-70"
    />
  )
}
