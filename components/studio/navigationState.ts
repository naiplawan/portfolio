import { createContext, useContext, useLayoutEffect } from 'react'
import {
  CalendarClock,
  ChartNoAxesCombined,
  FileText,
  Globe2,
  Images,
  Inbox,
  LayoutDashboard,
  ScanSearch,
  Settings2,
  History,
} from 'lucide-react'

export const navigation = {
  home: ['ภาพรวม', LayoutDashboard, 'dashboard home'],
  posts: ['คลังบทความ', FileText, 'articles journal posts'],
  site: ['จัดการเว็บไซต์', Globe2, 'website pages หน้าแรก แปลภาษา'],
  media: ['สื่อ', Images, 'media images รูปภาพ'],
  queue: ['ตั้งเวลา', CalendarClock, 'schedule เผยแพร่'],
  seo: ['SEO และภาพแชร์', ScanSearch, 'metadata og image คะแนน'],
  reports: ['วิเคราะห์ SEO', History, 'ประวัติ ลิงก์เสีย links'],
  traffic: ['สถิติ', ChartNoAxesCombined, 'analytics Google views'],
  customers: ['ลูกค้า', Inbox, 'inbox customers นัดหมาย'],
  settings: ['ตั้งค่าเว็บไซต์', Settings2, 'settings ราคา รับงาน เอฟเฟกต์'],
} as const
export type View = keyof typeof navigation
export const links = Object.keys(navigation) as View[]
export type Guard = { current: (() => boolean) | null }
export const Leave = createContext<Guard | null>(null)

// The active editor owns its draft. Block navigation during writes and confirm discards.
export function useLeaveGuard(dirty: boolean, busy: boolean) {
  const guardRef = useContext(Leave)
  useLayoutEffect(() => {
    if (!guardRef) return
    guardRef.current = () => !busy && (!dirty || window.confirm('ออกจากหน้านี้และทิ้งการแก้ไขที่ยังไม่ได้บันทึก?'))
    return () => {
      guardRef.current = null
    }
  }, [busy, dirty, guardRef])
}
