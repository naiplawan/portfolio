import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Download, Images, Trash2, Upload, X } from 'lucide-react'
import { downloadImage, errorMessage, privateImage, studioAction, StudioError, uploadImage } from '@/lib/studio/client'
import type { SavedImage } from '@/lib/sharing'

export type ImageLibrary = {
  items: SavedImage[]
  add: (item: SavedImage) => void
  remove: (id: string) => void
  expired: () => void
}

function Modal({ title, busy, close, children }: {
  title: string; busy: boolean; close: () => void; children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog className="st-photo-dialog" ref={ref} aria-label={title} onCancel={event => {
    event.preventDefault()
    if (!busy) close()
  }}>
    <div className="st-between"><h2>{title}</h2>
      <button className="st-icon" aria-label="ปิดหน้าต่าง" disabled={busy} onClick={close}><X size={19} /></button>
    </div>
    {children}
  </dialog>
}

async function openFile(file: File) {
  if (file.size > 12 * 1024 * 1024) throw new Error('ไฟล์ใหญ่เกิน 12 MB กรุณาลดขนาดภาพก่อน')
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const hex = Array.from(header, b => b.toString(16).padStart(2, '0')).join('')
  if (!/^89504e470d0a1a0a|^ffd8ff|^52494646.{8}57454250/.test(hex)) {
    throw new Error('เลือกไฟล์ภาพ JPG, PNG หรือ WebP')
  }
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null)
  if (!bitmap) throw new Error('เปิดรูปไม่ได้ กรุณาตรวจไฟล์แล้วเลือกใหม่')
  if (bitmap.width * bitmap.height > 40_000_000) {
    bitmap.close()
    throw new Error('กรุณาย่อรูปให้เล็กกว่า 40 ล้านพิกเซล')
  }
  return bitmap
}

function Crop({ bitmap, busy, submit }: {
  bitmap: ImageBitmap; busy: boolean; submit: (file: Blob) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [zoom, setZoom] = useState(100)
  const [x, setX] = useState(50)
  const [y, setY] = useState(50)
  const [failed, setFailed] = useState(false)
  const scale = Math.max(1200 / bitmap.width, 630 / bitmap.height) * zoom / 100
  const width = bitmap.width * scale
  const height = bitmap.height * scale
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.fillStyle = '#faf9f6'
    ctx.fillRect(0, 0, 1200, 630)
    ctx.drawImage(bitmap, (1200 - width) * x / 100, (630 - height) * y / 100, width, height)
  }, [bitmap, height, width, x, y])

  return <>
    <canvas ref={canvas} width={1200} height={630} role="img" aria-label="ตัวอย่างภาพหลังครอป" />
    <p className="st-hint">ต้นฉบับ {bitmap.width} × {bitmap.height} · บันทึกเป็น PNG 1200 × 630 พิกเซล</p>
    {scale > 1.01 && <p className="st-hint">กำลังขยายจากต้นฉบับ ภาพอาจดูไม่คมชัด</p>}
    <fieldset disabled={busy}>
      <label>ซูม<input type="range" min={100} max={300} value={zoom} onChange={e => setZoom(+e.target.value)} /><span>{zoom}%</span></label>
      {width > 1201 && <label>ซ้าย–ขวา<input type="range" value={x} onChange={e => setX(+e.target.value)} /><span>{x}%</span></label>}
      {height > 631 && <label>บน–ล่าง<input type="range" value={y} onChange={e => setY(+e.target.value)} /><span>{y}%</span></label>}
    </fieldset>
    {failed && <p role="alert" className="st-error">สร้างไฟล์ภาพไม่ได้ กรุณาเลือกไฟล์อื่น</p>}
    <div className="st-between">
      <button className="st-text" disabled={busy} onClick={() => { setZoom(100); setX(50); setY(50) }}>จัดกลางภาพ</button>
      <button className="st-button st-primary" disabled={busy} onClick={() =>
        canvas.current?.toBlob(file => file ? submit(file) : setFailed(true), 'image/png')}>
        <Check size={17} />{busy ? 'กำลังอัปโหลด…' : 'เก็บในคลังและใช้รูปนี้'}
      </button>
    </div>
  </>
}

export function ImagePicker({ library, choose, selected, standalone }: {
  library: ImageLibrary; choose?: (id: string) => void; standalone?: boolean; selected: string[]
}) {
  const input = useRef<HTMLInputElement>(null)
  const [bitmap, setBitmap] = useState<ImageBitmap>()
  const [gallery, setGallery] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => bitmap?.close(), [bitmap])

  function close() {
    setBitmap(undefined)
    setGallery(false)
    setError('')
  }
  function fail(error: unknown) {
    if (error instanceof StudioError && error.status === 401) {
      close()
      library.expired()
    } else setError(errorMessage(error))
  }
  async function upload(file: Blob) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const item = await uploadImage(file)
      library.add(item)
      choose?.(item.id)
      close()
    } catch (e) { fail(e) }
    finally { setBusy(false) }
  }
  async function manage(id: string, action: 'download' | 'remove') {
    if (busy || (action === 'remove' && !confirm('ลบรูปนี้ออกจากคลังถาวรหรือไม่?'))) return
    setBusy(true)
    setError('')
    try {
      if (action === 'download') await downloadImage(id)
      else {
        await studioAction({ action: 'removeImage', id })
        library.remove(id)
      }
    } catch (e) { fail(e) }
    finally { setBusy(false) }
  }

  const grid =         <ul className="st-gallery">{library.items.map((item, i) =>
          <li key={item.id}>
            {standalone ? <a className="st-thumb" href={privateImage(item.id)} target="_blank" rel="noreferrer" aria-label={'ดูรูปที่ ' + (i+1)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" src={privateImage(item.id)} width="1200" height="630" alt="" />
            </a> : <button className="st-thumb" disabled={busy} onClick={() => { choose?.(item.id); close() }} aria-label={'ใช้รูปที่ ' + (i + 1)}>
              {/* The original Studio cookie is required for private thumbnails. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" src={privateImage(item.id)} width="1200" height="630" alt="" />
            </button>}
            <div className="st-between st-photo-tools">
              <small>{new Date(item.added).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium' })}</small>
              <div className="st-actions">
                <button className="st-icon" disabled={busy} onClick={() => manage(item.id, 'download')}
                  title="ดาวน์โหลด PNG" aria-label={'ดาวน์โหลดรูปที่ ' + (i + 1)}><Download size={16} /></button>
                <button className="st-icon" disabled={busy || selected.includes(item.id)} aria-label={'ลบรูปที่ ' + (i + 1)}
                  onClick={() => manage(item.id, 'remove')}><Trash2 size={16} /></button>
              </div>
            </div>
          </li>)}</ul>
  return <div className="st-picker">
    <div className="st-actions">
      <input type="file" hidden ref={input} accept="image/png,image/jpeg,image/webp" aria-label="เลือกรูปภาพแชร์"
        onChange={async event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          setError('')
          setBusy(true)
          try { setBitmap(await openFile(file)) }
          catch (error) { setError(error instanceof Error ? error.message : 'กรุณาเลือกไฟล์อื่น') }
          finally { setBusy(false) }
        }} />
      <button className="st-button" disabled={busy} onClick={() => input.current?.click()}><Upload size={16}/>อัปโหลดรูป</button>
      {!standalone && <button className="st-text" disabled={busy} onClick={() => { setError(''); setGallery(true) }}>
        <Images size={16} />คลังรูป ({library.items.length})
      </button>}
    </div>
    <p className="st-hint">JPG, PNG หรือ WebP ขนาดไม่เกิน 12 MB เลือกส่วนที่จะแชร์ก่อนอัปโหลด</p>
    {error && !gallery && !bitmap && <p role="alert" className="st-error">{error}</p>}
    {standalone && grid}
    {(bitmap || gallery) && <Modal title={bitmap ? 'จัดกรอบภาพแชร์' : 'คลังรูปส่วนตัว'} close={close} busy={busy}>
      {error && <p role="alert" className="st-error">{error}</p>}
      {bitmap ? <Crop bitmap={bitmap} busy={busy} submit={upload}/> : <>
        <p className="st-hint">{library.items.length
          ? 'เลือกภาพเพื่อใช้กับภาษานี้ รูปที่อยู่ในร่าง หน้าที่เผยแพร่ หรือประวัติรุ่นจะลบไม่ได้'
          : 'ยังไม่มีรูปในคลัง อัปโหลดรูปแรกเพื่อใช้ได้หลายหน้าและหลายภาษา'}</p>
        {grid}
      </>}
    </Modal>}
  </div>
}
