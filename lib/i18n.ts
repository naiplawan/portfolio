/** English keeps the original URLs. Both languages render as static HTML. */
export type Locale = 'en' | 'th'
export type LocalizedProps = { locale: Locale }

export function localPath(locale: Locale, path: string): string {
  if (locale === 'en' || !path.startsWith('/') || path.startsWith('//')) return path
  return '/th' + path.replace(/^\/(?=[?#]|$)/, '')
}

/** During regeneration Vercel can render the English home page under /index. */
export function navigationPath(pathname: string): string {
  return pathname === '/index' ? '/' : pathname
}

export function languageSwitch(pathname: string) {
  const thai = /^\/th(?:\/|$)/.test(pathname)
  return thai
    ? { locale: 'en', href: pathname.slice(3) || '/', label: 'English' } as const
    : { locale: 'th', href: localPath('th', pathname), label: 'ภาษาไทย' } as const
}

export const langTag = { en: 'en-US', th: 'th-TH' } as const
