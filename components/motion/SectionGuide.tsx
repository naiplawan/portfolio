'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { PixelGroup } from '@/components/pixel/PixelSprite'
import { AVATAR, EQUIPMENT, WALKING_LEGS } from '@/components/pixel/sprites'
import type { LocalizedProps } from '@/lib/i18n'

type Chapter = { id: string; top: number; tool: keyof typeof EQUIPMENT; name: string }
type Stop = { current: Chapter; next?: Chapter }

/** A fixed hit area lets people click the guide without chasing a moving button. */
export function SectionGuide({ locale }: LocalizedProps) {
  const [stop, setStop] = useState<Stop>()
  const track = useRef<HTMLSpanElement>(null)
  const sprite = useRef<SVGSVGElement>(null)
  const th = locale === 'th'

  useEffect(() => {
    const main = document.getElementById('main-content')
    if (!main) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let chapters: Chapter[] = []
    let frame = 0
    let distance = 0
    let previous = -1
    let lastSection = ''
    let maxScroll = 0

    const draw = () => {
      frame = 0
      const y = window.scrollY
      const lead = Math.max(108, Math.min(160, window.innerHeight * 0.25))
      const position = y + lead
      const current = chapters.findLast(chapter => chapter.top <= position || y >= maxScroll - 1)
      if ((current?.id ?? '') !== lastSection) {
        lastSection = current?.id ?? ''
        setStop(current ? { current, next: chapters[chapters.indexOf(current) + 1] } : undefined)
      }
      if (!current || !sprite.current) return
      // Advance in whole pixels. No loop, movement or bobbing when scrolling stops.
      const start = chapters[0].top
      const progress = Math.min(1, Math.max(0, (position - start) / Math.max(1, maxScroll - start + lead)))
      const step = reduce.matches ? 0 : Math.round(distance * progress)
      if (step === previous) return
      previous = step
      sprite.current.style.transform = `translateX(${step}px)`
      sprite.current.dataset.frame = String(Math.floor(step / 3) % WALKING_LEGS.length)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw) }
    const measure = () => {
      chapters = Array.from(main.querySelectorAll<HTMLElement>('section[data-walk][id]')).map(section => ({
        id: section.id,
        tool: section.dataset.walk as Chapter['tool'],
        top: section.getBoundingClientRect().top + window.scrollY,
        name: section.querySelector('h2')?.textContent ?? section.id,
      }))
      maxScroll = document.documentElement.scrollHeight - window.innerHeight
      distance = Math.max(0, (track.current?.clientWidth ?? 0) - 32)
      schedule()
    }
    const sizes = new ResizeObserver(measure)
    sizes.observe(main)
    if (track.current) sizes.observe(track.current)
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', schedule, { passive: true })
    reduce.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', schedule)
      reduce.removeEventListener('change', schedule)
    }
  }, [])

  const label = stop?.next
    ? (th ? 'ไปยังส่วนถัดไป ' : 'Next section · ') + stop.next.name
    : (th ? 'กลับด้านบน' : 'Back to top')
  const Arrow = stop?.next ? ArrowDown : ArrowUp

  return (
    <a href={stop?.next ? '#' + stop.next.id : '#main-content'}
      aria-label={label} title={label} data-tool={stop?.current.tool}
      className="section-guide group">
      <span ref={track} className="relative h-10 min-w-0 flex-1 border-b border-dashed border-border">
        <svg ref={sprite} width="32" height="38" viewBox="0 0 16 19" shapeRendering="crispEdges"
          className="absolute bottom-0 left-0" aria-hidden>
          <PixelGroup sprite={AVATAR.head} />
          {AVATAR.eyesOpen.map(({ x, y }) => <rect key={x + '-' + y} x={x} y={y} width="1" height="1" className="px-h" />)}
          <PixelGroup sprite={EQUIPMENT[stop?.current.tool ?? 'laptop']} y={12} />
          {WALKING_LEGS.map((legs, i) => <PixelGroup key={i} sprite={legs} y={16} className={`walk-step legs-${i}`} />)}
        </svg>
      </span>
      <Arrow className="shrink-0 text-muted-foreground group-hover:text-accent" size={14} aria-hidden />
    </a>
  )
}
