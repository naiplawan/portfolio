'use client'

import { useEffect, useRef } from 'react'
import { MOTION_OK } from './media'

const glyphs = '01<>/{}#*'

interface DecodeTextProps {
  text: string
  className?: string
}

/**
 * Scrambles short label text into place once, like a terminal resolving output.
 * The real text is rendered on the server and is what screen readers get.
 */
export function DecodeText({ text, className }: DecodeTextProps) {
  const root = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const label = root.current
    if (!label || !('IntersectionObserver' in window)) return
    const motion = window.matchMedia(MOTION_OK)
    if (!motion.matches) return

    let timer: number | undefined
    let stopped = false
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || stopped) return
      observer.disconnect()
      const start = performance.now()
      const tick = () => {
        const elapsed = performance.now() - start
        if (elapsed >= 800) return stop()
        const revealed = Math.floor(text.length * Math.max(0, elapsed - 200) / 600)
        label.textContent = text.slice(0, revealed) + text.slice(revealed).replace(/\S/g,
          () => glyphs[Math.floor(Math.random() * glyphs.length)])
        timer = window.setTimeout(tick, 50)
      }
      tick()
    }, { rootMargin: `0px 0px -${Math.round(window.innerHeight * 0.1)}px` })

    const stop = () => {
      stopped = true
      observer.disconnect()
      window.clearTimeout(timer)
      motion.removeEventListener('change', stop)
      if (label.textContent !== text) label.textContent = text
    }
    observer.observe(label)
    motion.addEventListener('change', stop)
    return stop
  }, [text])

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span key={text} ref={root} aria-hidden="true">
        {text}
      </span>
    </span>
  )
}
