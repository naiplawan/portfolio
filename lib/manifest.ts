import type { MetadataRoute } from 'next'
import { FIRST_NAME, PROFESSIONAL_INFO } from '@/lib/constants'
import { contentFor } from '@/lib/content'
import { langTag, localPath, type Locale } from '@/lib/i18n'

export function siteManifest(locale: Locale) {
  const th = locale === 'th'
  const icons = [{ src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }]
  const manifest: MetadataRoute.Manifest = {
    // A single app identity, with a localized launch page and shortcuts.
    id: '/',
    name: PROFESSIONAL_INFO.name + (th ? ' — แฟ้มผลงาน' : ' — Portfolio'),
    short_name: th ? 'ผลงาน ' + FIRST_NAME : FIRST_NAME + ' Portfolio',
    description: contentFor(locale).seo.manifestDescription,
    start_url: localPath(locale, '/'),
    display: 'standalone',
    background_color: '#faf9f6',
    theme_color: '#1a753b',
    orientation: 'portrait-primary',
    scope: '/',
    lang: langTag[locale],
    categories: ['business', 'productivity', 'portfolio'],
    icons: [{ ...icons[0], purpose: 'any' }, { ...icons[0], purpose: 'maskable' }],
    shortcuts: [
      {
        name: th ? 'ดูผลงาน' : 'View projects',
        short_name: th ? 'ผลงาน' : 'Projects',
        description: th ? 'ดูผลงานและกรณีศึกษา' : 'Explore projects and case studies',
        url: localPath(locale, '/projects'), icons,
      },
      {
        name: th ? 'ติดต่อผม' : 'Contact me',
        short_name: th ? 'ติดต่อ' : 'Contact',
        description: th ? 'ติดต่อเพื่อคุยเรื่องงาน' : 'Get in touch for collaboration',
        url: localPath(locale, '/contact'), icons,
      },
    ],
  }
  return Response.json(manifest, { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Content-Language': langTag[locale] } })
}
