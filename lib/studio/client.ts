import type { Entry } from '@/lib/journal/model'
import type { AuthAction } from './auth'
import type { ProofRequest } from './verification'
import type { Edit } from './catalog'
import type { CardPreview, PageEdit, SavedImage } from '@/lib/sharing'
import type { Locale } from '@/lib/i18n'

export class StudioError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

type Command = import('./control').ControlAction | AuthAction | ProofRequest | Edit | PageEdit | { action: 'read' | 'session' | 'pages' } | { action: 'removeImage'; id: string }

async function send(path: string, data: string | Blob, action: string, signal?: AbortSignal) {
  let response: Response
  try {
    response = await fetch('/api/studio' + path, {
      method: 'POST', credentials: 'same-origin', cache: 'no-store', signal,
      headers: { 'Content-Type': typeof data === 'string' ? 'application/json' : 'image/png', 'X-Journal-Studio': '1' },
      body: data,
    })
  } catch {
    throw new StudioError(0, 'เชื่อมต่อไม่ได้ ตรวจเครือข่ายแล้วลองอีกครั้ง')
  }
  if (!response.ok) {
    const code = (await response.json().catch(() => null))?.error
    if (code === 'inUse') throw new StudioError(409, 'รูปนี้ยังใช้ในหน้าเว็บ บทความ ร่าง หรือประวัติรุ่น จึงลบไม่ได้')
    if (code === 'invalidImage') throw new StudioError(400, 'รูปไม่ถูกต้อง กรุณาเลือกไฟล์ภาพใหม่')
    const messages: Record<number, string> = {
      400: 'ข้อมูลไม่ครบหรือรูปแบบไม่ถูกต้อง โปรดตรวจอีกครั้ง',
      401: action === 'activate' ? 'รหัสเปิดใช้งานไม่ถูกต้องหรือถูกใช้ไปแล้ว' :
        action === 'login' || action === 'changePassword' || action === 'verifySite' ? 'รหัสผ่านไม่ถูกต้อง' :
        'หมดเวลาใช้งาน โปรดเข้าสู่ระบบอีกครั้ง',
      403: 'กรุณาเปิด Studio ที่เว็บไซต์หลักของคุณ',
      404: 'ระบบจัดการเปิดให้ใช้ที่เว็บไซต์หลักเท่านั้น',
      409: action === 'verifySite' ? 'ข้อมูลการยืนยันถูกแก้ไขจากอีกหน้าต่าง กดโหลดข้อมูลล่าสุดแล้วลองอีกครั้ง' :
        action.endsWith('Page') ? 'หน้านี้มีรุ่นใหม่กว่า กรุณาโหลดข้อมูลล่าสุดก่อนแก้ไขอีกครั้ง' :
        'มีฉบับใหม่กว่า หรือชื่อ URL นี้ถูกใช้แล้ว โปรดสำรองร่างและโหลดข้อมูลล่าสุดก่อนแก้อีกครั้ง',
      413: 'ไฟล์หรือคลังมีขนาดใหญ่เกินไป สำรองไฟล์แล้วลดขนาดเนื้อหาก่อนลองอีกครั้ง',
      422: 'ไม่พบรูปนี้ในคลัง กรุณาเลือกภาพแชร์ใหม่หรือกลับไปใช้รูปเดิม',
      429: 'ลองเข้าสู่ระบบหลายครั้งเกินไป โปรดรอ 10 นาที',
    }
    throw new StudioError(response.status, messages[response.status] || 'ระบบจัดเก็บไม่พร้อมใช้งาน ลองใหม่อีกครั้ง')
  }
  return response
}

export async function studioAction<T = void>(body: Command): Promise<T> {
  return (await send('', JSON.stringify(body), body.action)).json()
}

export async function uploadImage(file: Blob): Promise<SavedImage> {
  return (await send('/images', file, 'upload')).json()
}

export async function previewImage(locale: Locale, image: CardPreview, signal: AbortSignal) {
  return (await send('/images', JSON.stringify({ locale, image }), 'preview', signal)).blob()
}

export function errorMessage(error: unknown) {
  return error instanceof StudioError ? error.message : 'ทำรายการไม่สำเร็จ ลองใหม่อีกครั้ง'
}

function downloadFile(fileName: string, file: Blob) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = fileName
  link.click()
  const url = link.href
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function downloadJson(fileName: string, json: string) {
  downloadFile(fileName, new Blob([json], { type: 'application/json' }))
}

export function serialize(entry: Entry) {
  return JSON.stringify(entry, null, 2) + '\n'
}

export function downloadEntry(slug: string, entry: Entry) {
  downloadJson((slug.replace(/[^a-z0-9-]/g, '') || 'draft') + '.json', serialize(entry))
}

export const privateImage = (id: string) => '/api/studio/images?id=' + encodeURIComponent(id)

export async function downloadImage(id: string) {
  // WebKit may omit Sec-Fetch-Site on direct downloads. Keep the authenticated request same-origin.
  const response = await fetch(privateImage(id), { credentials: 'same-origin', cache: 'no-store' })
  if (!response.ok || response.headers.get('content-type') !== 'image/png') {
    throw new StudioError(response.status, 'ดาวน์โหลดภาพไม่ได้ กรุณาลองอีกครั้ง')
  }
  downloadFile('share-' + id + '.png', await response.blob())
}
