'use client'

import type { Locale } from '@/lib/i18n'
export function SkipLink({ locale = 'en' }: { locale?: Locale }) {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70]
                 rounded-lg bg-foreground font-medium text-background focus:px-4 focus:py-2
                 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      onClick={(event) => {
        const main = document.getElementById('main-content')
        if (!main) return
        event.preventDefault()
        main.focus({ preventScroll: true })
        main.scrollIntoView({ behavior: 'instant' })
      }}
    >
      {locale === 'th' ? 'ข้ามไปยังเนื้อหาหลัก' : 'Skip to main content'}
    </a>
  )
}
