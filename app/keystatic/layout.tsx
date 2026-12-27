import { SITE_URL } from '@/lib/constants'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Content admin',
  metadataBase: new URL(SITE_URL),
  robots: { index: false, follow: false },
}

export default function KeystaticLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
