'use client'

import Image from 'next/image'
import { Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useId, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { useHydrated } from '@/components/ui/use-hydrated'
import type { Locale } from '@/lib/i18n'

interface PreviewProps {
  slug: string
  title: string
  src: string
  locale: Locale
  alt: string
  width?: number
  height?: number
  eager?: boolean
}

type View = { label: string; alt: string; position?: string; zoom?: number }

/** The views are crops of one real screenshot. Switching never fetches another image. */
function viewsFor(slug: string, alt: string, th: boolean): View[] {
  const overview = { label: th ? 'ภาพรวม' : 'Overview', alt }
  switch (slug) {
    case 'perd-wai':
      return [
        { label: th ? 'ผลคาดการณ์' : 'Forecast', position: '50% 64.3%', alt: th ? 'กราฟเงินสดหกเดือนและยอดขายสามกรณี' : 'Six-month cash forecast and three sales scenarios' },
        { label: th ? 'ข้อมูลตั้งต้น' : 'Inputs', position: '50% 22.2%', alt: th ? 'แบบฟอร์มค่าใช้จ่ายและสมมติฐานยอดขาย' : 'Inputs for costs and sales assumptions' },
      ]
    case 'layer-3d':
      return [overview, { label: th ? 'เครื่องพิมพ์' : 'Printer', zoom: 1.73, position: '86% 55%', alt: th ? 'ภาพขยายโมเดลเครื่องพิมพ์สามมิติ' : 'Close-up of the 3D printer and model on its bed' }]
    case 'cafe-nme':
      return [overview, { label: th ? 'คิดเงิน' : 'Checkout', zoom: 1.7, position: '100% 100%', alt: th ? 'ตะกร้าสินค้าและยอดชำระจากข้อมูลตัวอย่าง' : 'Cart and amount due for a demo order' }]
    default:
      return [overview]
  }
}

function tilt(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType !== 'mouse' || !window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return
  // Measure the stationary link, so the moving window never feeds its position back into the tilt.
  const link = event.currentTarget
  const rect = link.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width - 0.5
  const y = (event.clientY - rect.top) / rect.height - 0.5
  link.style.setProperty('--rotate-x', (-5 * y).toFixed(2) + 'deg')
  link.style.setProperty('--rotate-y', (7 * x).toFixed(2) + 'deg')
  link.style.setProperty('--shine', (x * 70).toFixed(1) + '%')
}

export function ProjectPreview({ slug, title, src, locale, alt, width, height, eager }: PreviewProps) {
  const th = locale === 'th'
  const hydrated = useHydrated()
  const dialog = useRef<HTMLDialogElement>(null)
  const [active, setActive] = useState(0)
  const [opened, setOpened] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  const views = viewsFor(slug, alt, th)
  const current = views[active]
  const viewTitle = `${title} / ${current.label}`
  const label = th ? `ดูภาพเต็มของ ${viewTitle}` : `View full screenshot of ${viewTitle}`
  const heading = useId()

  const expand = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.current?.showModal) return
    event.preventDefault()
    setOpened(true)
    dialog.current.showModal()
  }
  const anchor = { href: src, target: '_blank', rel: 'noopener noreferrer', onClick: expand }
  const dimensions = width && height ? { width, height } : { fill: true }

  return (
    <figure className="preview">
      <a {...anchor} aria-label={label} className="preview-window" aria-haspopup={hydrated ? 'dialog' : undefined}
        onPointerMove={tilt}>
        <span className="preview-device">
          <span className="preview-bar font-mono" aria-hidden>
            <i /><span className="truncate px-7">{viewTitle}</span><Maximize2 size={13} />
          </span>
          <span className="preview-display">
            <Image
              src={src}
              alt={current.alt}
              loading={eager ? 'eager' : 'lazy'}
              fetchPriority={eager ? 'high' : 'auto'}
              {...dimensions}
              sizes="(max-width: 767px) 92vw, (max-width: 1200px) 50vw, 620px"
              className={views.length === 1 ? 'object-contain' : 'object-cover'}
              style={{ objectPosition: current.position, transformOrigin: views[1]?.position, transform: current.zoom ? `scale(${current.zoom})` : undefined }}
            />
          </span>
        </span>
      </a>
      <figcaption className="flex min-h-11 items-center justify-between gap-2 text-xs text-muted-foreground">
        {hydrated && views.length > 1 ? (
          <div role="group" aria-label={th ? `เลือกมุมมอง ${title}` : `${title} preview`} className="flex gap-4">
            {views.map((view, i) => (
              <button key={view.label} type="button" aria-pressed={i === active} onClick={() => setActive(i)}
                className="min-h-11 underline-offset-4 aria-pressed:font-semibold aria-pressed:text-accent aria-pressed:underline">
                {view.label}
              </button>
            ))}
          </div>
        ) : <span>{current.label}</span>}
        <a {...anchor} className="inline-flex min-h-11 items-center gap-1.5 hover:text-accent" aria-haspopup={hydrated ? 'dialog' : undefined}>
          {th ? 'ภาพเต็ม' : 'Full view'}<span className="sr-only"> {title}</span> <Maximize2 aria-hidden className="h-4 w-4" />
        </a>
      </figcaption>
      <dialog ref={dialog} aria-labelledby={heading} className="screenshot-dialog"
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}
        onClose={() => { setZoomed(false); setOpened(false) }}>
        <div className="flex items-center gap-4 border-b bg-background px-4">
          <span id={heading} className="mr-auto truncate font-mono text-sm">{title}</span>
          <button type="button" onClick={() => setZoomed(!zoomed)} aria-pressed={zoomed} aria-label={th ? 'ขยายภาพ' : 'Zoom image'} className="grid h-11 w-11 place-items-center">
            {zoomed ? <ZoomOut aria-hidden size={18} /> : <ZoomIn aria-hidden size={18} />}
          </button>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={th ? 'ปิดภาพ' : 'Close screenshot'} className="grid h-11 w-11 place-items-center">
            <X aria-hidden size={20} />
          </button>
        </div>
        {opened && <div className="screenshot-scroll" role="region" aria-label={label} tabIndex={0}>
          <Image src={src} alt={alt} unoptimized width={width ?? 0} height={height ?? 0}
            className="h-auto max-w-none" style={{ width: zoomed ? '200%' : '100%' }} />
        </div>}
      </dialog>
    </figure>
  )
}
