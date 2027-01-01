'use client'

import { useEffect, useRef } from 'react'
import { MOTION_OK } from './media'

interface RevealRowsProps {
  children: React.ReactNode
  rows: string
  className?: string
}

/** Keep links readable and focusable even during a fast scroll or anchor jump. */
export function RevealRows({ children, rows, className }: RevealRowsProps) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = root.current
    if (!container || !('IntersectionObserver' in window)) return

    const motion = window.matchMedia(MOTION_OK)
    if (!motion.matches) return

    const animations = new Map<Element, Animation>()
    const observer = new IntersectionObserver((entries) => {
      let index = 0
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        if (target.matches(':focus-within') || !motion.matches) continue
        const animation = target.animate(
          [{ transform: 'translateY(6px)', opacity: 0.8 }, { transform: 'translateY(0)', opacity: 1 }],
          { duration: 200, delay: Math.min(index++, 3) * 50, easing: 'steps(3, end)', fill: 'backwards' }
        )
        animations.set(target, animation)
        animation.onfinish = animation.oncancel = () => animations.delete(target)
      }
    })

    for (const row of container.querySelectorAll(rows)) {
      if (row.getBoundingClientRect().top >= window.innerHeight) observer.observe(row)
    }
    const onFocus = (event: FocusEvent) => {
      const row = event.target instanceof Element && event.target.closest(rows)
      if (row) {
        observer.unobserve(row)
        animations.get(row)?.cancel()
      }
    }
    const stop = () => {
      observer.disconnect()
      animations.forEach((animation) => animation.cancel())
      animations.clear()
      container.removeEventListener('focusin', onFocus)
      motion.removeEventListener('change', stop)
    }
    container.addEventListener('focusin', onFocus)
    motion.addEventListener('change', stop)
    return stop
  }, [rows])

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  )
}
