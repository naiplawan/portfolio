'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Boxes, ChevronLeft, ChevronRight, Dna, Maximize2, MoveHorizontal, Pause, Play, Terminal, X } from 'lucide-react'
import { useHydrated } from '@/components/ui/use-hydrated'
import type { LocalizedProps } from '@/lib/i18n'
import type { Viewer } from './viewer'
import './lab.css'

const views = [
  {
    icon: Boxes, name: 'lab', en: 'Lab', th: 'แล็บ',
    description: 'A scientist holding a flask between a DNA model and a retro computer',
    thai: 'นักวิทยาศาสตร์ถือขวดทดลองระหว่างโมเดล DNA กับคอมพิวเตอร์จอแก้ว',
  },
  {
    icon: Dna, name: 'dna', en: 'DNA', th: 'DNA',
    description: 'A double helix above a green light with four test tubes',
    thai: 'เกลียวคู่ DNA ลอยอยู่เหนือแท่นไฟสีเขียวข้างหลอดทดลองสี่หลอด',
  },
  {
    icon: Terminal, name: 'terminal', en: 'Terminal', th: 'เทอร์มินัล',
    description: 'A miniature programming desk with a glowing terminal and a succulent',
    thai: 'โต๊ะเขียนโค้ดจิ๋วพร้อมหน้าจอเทอร์มินัลเรืองแสงและต้นไม้กระถางเล็ก',
  },
]

export function LabExplorer({ locale }: LocalizedProps) {
  const th = locale === 'th'
  const hydrated = useHydrated()
  const [view, setView] = useState(0)
  const [live, setLive] = useState(false)
  const [paused, setPaused] = useState(false)
  const [optIn, setOptIn] = useState(false)
  const [saving, setSaving] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const inline = useRef<HTMLDivElement>(null)
  const expanded = useRef<HTMLDivElement>(null)
  const viewer = useRef<Viewer | null>(null)
  const selected = useRef(0)
  const titleId = useId()
  const labTitle = th ? 'ห้องแล็บ 3 มิติ' : '3D lab'
  const rotate = th ? 'ลากเพื่อหมุน' : 'Drag to rotate'
  const keyboard = th ? 'ใช้ปุ่มลูกศรเพื่อหมุน กด Home เพื่อกลับมุมเริ่มต้น' : 'Use arrow keys to rotate and Home to reset'
  const toggleLabel = paused
    ? (th ? 'เล่นแอนิเมชันต่อ' : 'Resume animation')
    : (th ? 'หยุดแอนิเมชันชั่วคราว' : 'Pause animation')
  const description = th ? views[view].thai : views[view].description
  const greeting = th
    ? 'แตะตัวผมเพื่อทักทาย หรือแตะ DNA กับคอมพิวเตอร์เพื่อดูใกล้ ๆ'
    : 'Tap me to say hello, or tap the DNA or the computer for a closer look.'

  const choose = useCallback((index: number) => {
    selected.current = index
    setView(index)
    viewer.current?.select(index)
  }, [])

  useEffect(() => {
    const host = inline.current
    if (!host || !window.IntersectionObserver || !window.ResizeObserver) return
    let gone = false
    let canvas: HTMLCanvasElement | undefined
    const cleanup = () => {
      viewer.current?.dispose()
      viewer.current = null
      canvas?.removeEventListener('webglcontextlost', lost)
      canvas?.remove()
    }
    function lost() {
      cleanup()
      setLive(false)
    }
    async function mount() {
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      if (connection?.saveData && !optIn) {
        setSaving(true)
        return
      }
      try {
        canvas = document.createElement('canvas')
        const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
        if (!gl) return
        const { startViewer } = await import('./viewer')
        const target = dialog.current?.open ? expanded.current : inline.current
        if (gone || !target || gl.isContextLost()) return
        canvas.setAttribute('role', 'slider')
        canvas.setAttribute('aria-label', labTitle + ' · ' + keyboard)
        canvas.setAttribute('aria-valuemin', '0')
        canvas.setAttribute('aria-valuemax', '359')
        canvas.setAttribute('aria-valuenow', '0')
        canvas.tabIndex = 0
        canvas.addEventListener('webglcontextlost', lost)
        target.append(canvas)
        viewer.current = startViewer(canvas, gl, selected.current, choose)
        setLive(true)
      } catch {
        // Blocked WebGL, a failed chunk, or insufficient GPU memory leaves the posters usable.
        if (!gone) cleanup()
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || gone) return
      observer.disconnect()
      void mount()
    })
    observer.observe(host)
    return () => {
      gone = true
      observer.disconnect()
      cleanup()
    }
  }, [labTitle, keyboard, optIn, choose])

  function open() {
    dialog.current?.showModal()
    if (viewer.current) {
      expanded.current?.append(viewer.current.canvas)
      viewer.current.canvas.focus({ preventScroll: true })
    }
  }
  function close() {
    if (viewer.current) inline.current?.append(viewer.current.canvas)
  }

  function stage(large: boolean) {
    const zoom = large ? (th ? 'ปิดห้องแล็บ' : 'Close lab') : (th ? 'ขยายห้องแล็บ' : 'Expand lab')
    return (
      <div className="lab-stage" data-scene={views[view].name} data-paused={paused || !live}>
        <div className="lab-sky" aria-hidden>
          <i /><i /><i /><i />
        </div>
        <div className="lab-art">
          <div className="lab-print" role="img" aria-label={description} />
          <div className="lab-slot" ref={large ? expanded : inline} />
        </div>
        {live && <span className="lab-hint font-mono" aria-hidden><MoveHorizontal size={15} />{rotate}</span>}
        {hydrated && (
          <>
            <div className="lab-controls">
              {large && live && (
                <button className="lab-turn" type="button" aria-label={th ? 'หมุนซ้าย' : 'Rotate left'}
                  onClick={() => viewer.current?.rotate(-30)}>
                  <ChevronLeft size={20} aria-hidden />
                </button>
              )}
              <div className="lab-views" role="group" aria-label={th ? 'เลือกมุมห้องแล็บ' : 'Lab views'}>
                {views.map(({ icon: Icon, name, ...labels }, index) => (
                  <button key={name} type="button" aria-pressed={view === index} onClick={() => choose(index)}
                    title={labels[locale]} aria-label={labels[locale]}>
                    <Icon size={16} aria-hidden />
                    <span>{labels[locale]}</span>
                  </button>
                ))}
              </div>
              {large && live && (
                <button className="lab-turn" type="button" aria-label={th ? 'หมุนขวา' : 'Rotate right'}
                  onClick={() => viewer.current?.rotate(30)}>
                  <ChevronRight size={20} aria-hidden />
                </button>
              )}
            </div>
            <div className="lab-actions">
              {saving && !optIn && (
                <button type="button" title={labTitle} aria-label={th ? 'โหลดโมเดล 3 มิติ' : 'Load 3D model'}
                  onClick={() => setOptIn(true)}>3D</button>
              )}
              {live && (
                <button type="button" className="lab-motion" title={toggleLabel} aria-label={toggleLabel}
                  onClick={() => { setPaused(!paused); viewer.current?.pause(!paused) }}>
                  {paused ? <Play size={16} /> : <Pause size={16} />}
                </button>
              )}
              <button type="button" title={zoom} aria-label={zoom} aria-haspopup={large ? undefined : 'dialog'}
                onClick={large ? () => dialog.current?.close() : open}>
                {large ? <X size={20} /> : <Maximize2 size={16} />}
              </button>
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="lab-explorer" role="group" aria-label={labTitle}>
      {stage(false)}
      <dialog ref={dialog} className="lab-dialog" aria-labelledby={titleId} onClose={close}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}>
        <div className="lab-enlarged">
          <h2 id={titleId} className="sr-only">{labTitle}</h2>
          {stage(true)}
          <p className="lab-caption" aria-live="polite">{live && view === 0 ? greeting : description}</p>
        </div>
      </dialog>
    </div>
  )
}
