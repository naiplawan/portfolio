import type { Entry } from '@/lib/journal/model'
import type { AuthAction } from './auth'
import type { ProofRequest } from './verification'
import type { Edit } from './catalog'
import { serialize } from './drafts'

export class StudioError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export async function studioAction<T = void>(body: AuthAction | ProofRequest | Edit | { action: 'read' | 'session' }): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api/studio', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-Journal-Studio': '1' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new StudioError(0, 'เชื่อมต่อไม่ได้ ตรวจเครือข่ายแล้วลองอีกครั้ง')
  }
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: 'ข้อมูลไม่ครบหรือรูปแบบไม่ถูกต้อง โปรดตรวจอีกครั้ง',
      401: body.action === 'activate' ? 'รหัสเปิดใช้งานไม่ถูกต้องหรือถูกใช้ไปแล้ว' :
        body.action === 'login' || body.action === 'changePassword' || body.action === 'verifySite' ? 'รหัสผ่านไม่ถูกต้อง' :
        'หมดเวลาใช้งาน โปรดเข้าสู่ระบบอีกครั้ง',
      403: 'กรุณาเปิด Studio ที่เว็บไซต์หลักของคุณ',
      404: 'ระบบจัดการเปิดให้ใช้ที่เว็บไซต์หลักเท่านั้น',
      409: body.action === 'verifySite' ? 'ข้อมูลการยืนยันถูกแก้ไขจากอีกหน้าต่าง กดโหลดข้อมูลล่าสุดแล้วลองอีกครั้ง' :
        'มีฉบับใหม่กว่า หรือชื่อ URL นี้ถูกใช้แล้ว โปรดสำรองร่างและโหลดข้อมูลล่าสุดก่อนแก้อีกครั้ง',
      413: 'ไฟล์หรือคลังมีขนาดใหญ่เกินไป สำรองไฟล์แล้วลดขนาดเนื้อหาก่อนลองอีกครั้ง',
      429: 'ลองเข้าสู่ระบบหลายครั้งเกินไป โปรดรอ 10 นาที',
    }
    throw new StudioError(response.status, messages[response.status] || 'ระบบจัดเก็บไม่พร้อมใช้งาน ลองใหม่อีกครั้ง')
  }
  return response.json()
}

export function errorMessage(error: unknown) {
  return error instanceof StudioError ? error.message : 'ทำรายการไม่สำเร็จ ลองใหม่อีกครั้ง'
}

export function downloadJson(fileName: string, json: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  link.download = fileName
  link.click()
  const url = link.href
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function downloadEntry(slug: string, entry: Entry) {
  downloadJson((slug.replace(/[^a-z0-9-]/g, '') || 'draft') + '.json', serialize(entry))
}
