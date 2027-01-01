import type { Metadata } from 'next'
import { Geist, JetBrains_Mono, Noto_Sans_Thai } from 'next/font/google'
import { Providers } from '@/components/layout/providers'
import '@/app/globals.css'
import '@/components/journal/journal.css'
import './studio.css'
import './sharing.css'
import './seo-score.css'
import './center.css'
import './workspace.css'

// Next can share font preload hints across layouts. Load Studio faces on use.
const thai = Noto_Sans_Thai({ subsets: ['thai'], variable: '--font-thai', preload: false })
const geist = Geist({ subsets: ['latin'], variable: '--font-display' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', preload: false })

export const metadata: Metadata = {
  title: 'จัดการเว็บไซต์ · Portfolio Studio',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <html lang="th" className={thai.variable + ' ' + geist.variable + ' ' + mono.variable} suppressHydrationWarning>
    <body className="antialiased"><Providers>{children}</Providers></body>
  </html>
}
