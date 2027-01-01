import '@/app/globals.css'
import { liveSite } from '@/lib/journal/live'
import { Visit } from '@/components/analytics/Visit'
import { SiteEffects } from '@/components/motion/SiteEffects'
import { initialSettings } from '@/lib/studio/control'
import { Suspense } from 'react'
import type { Locale } from '@/lib/i18n'
import { Providers } from '@/components/layout/providers'
import nextDynamic from 'next/dynamic'

import { SkipLink } from '@/components/accessibility/skip-link'
import { ClientErrorBoundary } from '@/components/layout/error-boundary'
import NavBar from '@/components/portfolio/NavBar'
import Footer from '@/components/portfolio/Footer'
import { KonamiCode } from '@/components/motion/KonamiCode'
import { SiteStructuredData } from '@/components/seo/structured-data'
import { Geist, Inter, JetBrains_Mono, Silkscreen, Noto_Sans_Thai } from 'next/font/google'

const Analytics = nextDynamic(() => import('@/components/analytics').then(mod => mod.Analytics))

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  preload: true,
  weight: ['500', '600'],
})

const silkscreen = Silkscreen({
  subsets: ['latin'],
  variable: '--font-pixel',
  display: 'swap',
  preload: false,
  weight: ['400'],
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
  preload: false,
  weight: ['400', '500', '600'],
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
  preload: false,
  weight: ['400', '500', '600'],
})

const thai = Noto_Sans_Thai({
  subsets: ['thai'],
  variable: '--font-thai',
  display: 'swap',
  preload: false,
})

interface RootLayoutProps {
  children: React.ReactNode;
  locale: Locale;
}

export default async function RootDocument({ children, locale }: RootLayoutProps) {
  const site = await liveSite()
  const settings = site?.settings ?? initialSettings
  return (
    <html data-scroll-lab={settings.effects || undefined} lang={locale} className={`${geist.variable} ${inter.variable} ${jetbrainsMono.variable} ${silkscreen.variable} ${thai.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Let GSAP assets hide their first frame until hydration (see .motion-ok in globals.css)
              if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
                document.documentElement.classList.add('motion-ok');
                // Keep the static illustration if a client bundle fails to load.
                window.addEventListener('load', () => document.documentElement.classList.remove('motion-ok'), { once: true });
              }

              // Prevent flash of wrong theme
              (function() {
                const themeKey = 'portfolio-theme';
                try {
                  const stored = localStorage.getItem(themeKey);
                  if (stored) {
                    const parsed = stored[0] === '{' || stored[0] === '"' ? JSON.parse(stored) : stored;
                    const theme = typeof parsed === 'string' ? parsed : parsed && parsed.theme;
                    if (theme === 'dark' || theme === 'light') {
                      document.documentElement.classList.add(theme);
                    } else if (theme === 'system') {
                      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                      document.documentElement.classList.add(systemTheme);
                    }
                  }
                } catch {
                  // Leave the theme to the system when storage is blocked.
                }
              })();
            `,
          }}
        />
        <SiteStructuredData site={site} locale={locale} />
      </head>
      <body className="antialiased bg-background text-foreground min-h-screen font-body overflow-x-hidden max-w-full">
        <Providers>
          <SkipLink locale={locale} />
          <Suspense fallback={null}>
            {settings.stats && <Visit/>}
            <Analytics webAnalytics={process.env.VERCEL_ENV === 'production'} />
          </Suspense>
          <NavBar email={site?.contact.email} locale={locale} />
          <main id="main-content" tabIndex={-1} className="min-h-screen pt-14 focus:outline-none">
            <ClientErrorBoundary>{children}</ClientErrorBoundary>
          </main>
          <Footer contact={site?.contact} locale={locale} />
          {settings.secrets && <KonamiCode locale={locale} />}
          <SiteEffects cursor={settings.cursor} effects={settings.effects} />
        </Providers>
      </body>
    </html>
  )
}
