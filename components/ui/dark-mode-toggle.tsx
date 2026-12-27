'use client'

import type { Locale } from '@/lib/i18n'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useHydrated } from './use-hydrated'

export function DarkModeToggle({ locale = 'en' }: { locale?: Locale }) {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useHydrated()

  // Reserve the same footprint before mount so the nav doesn't shift
  if (!mounted) {
    return <span className="inline-block h-9 w-9" aria-hidden="true" />
  }

  const isDark = resolvedTheme === 'dark'

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      aria-label={locale === 'th' ? (isDark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด') : `Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  )
}
