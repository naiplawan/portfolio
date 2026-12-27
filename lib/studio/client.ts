import type { Entry } from '@/lib/journal/model'
import { serialize } from './drafts'

export async function studioAction<T>(body: object): Promise<T> {
  const response = await fetch('/api/studio', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Journal-Studio': '1' },
    body: JSON.stringify(body),
  })
  if (response.status === 409) throw new Error('บทความนี้อาจเปลี่ยนบน GitHub แล้ว หรือไม่พบความแตกต่าง กลับคลังแล้วดึงเวอร์ชันล่าสุดก่อนแก้ไข')
  if (response.status === 413) throw new Error('เนื้อหายาวเกินไป ลองแบ่งเป็นสองบทความ')
  if (!response.ok) throw new Error('เชื่อมต่อ GitHub ไม่สำเร็จ ตรวจด้วย gh auth status หรือใช้วิธีคัดลอกไฟล์ด้านล่าง')
  return response.json()
}

export function downloadEntry(slug: string, entry: Entry) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([serialize(entry)], { type: 'application/json' }))
  link.download = (slug.replace(/[^a-z0-9-]/g, '') || 'draft') + '.json'
  link.click()
  const url = link.href
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
