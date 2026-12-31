// @vitest-environment node
import { expect, test, vi } from 'vitest'
import { sitePages } from '@/lib/share-pages'
import { searchProfile } from '@/lib/search-profile'
import { localPath } from '@/lib/i18n'
import { SITE_URL } from '@/lib/constants'

vi.mock('@/lib/data/projects-data', () => ({
  getProjectArchive: async () => ({ projects: [], source: 'github' }),
}))
vi.mock('@/lib/journal/live', () => ({
  liveSite: async () => undefined,
  liveArticles: async () => [],
  livePages: async () => sitePages().map(({ path }) => ({
    path,
    published: {
      en: { title: 'English ' + path, description: 'Summary ' + path },
      th: { title: 'ไทย ' + path, description: 'สรุป ' + path },
    },
    draft: { th: { title: 'Unpublished' } },
  })),
}))

for (const locale of ['en', 'th'] as const) {
  test('search profile uses published metadata for ' + locale, async () => {
    const text = await (await searchProfile(locale)).text()
    const pages = sitePages()
    const matched = pages.filter(({ path }) => {
      const title = (locale === 'th' ? 'ไทย ' : 'English ') + path
      const summary = (locale === 'th' ? 'สรุป ' : 'Summary ') + path
      return text.includes('[' + title + '](' + SITE_URL + localPath(locale, path) + ')') && text.includes(summary)
    })
    expect(matched.length).toBe(pages.length)
    expect(text).not.toContain('Unpublished')
    expect(text).not.toContain(locale === 'th' ? 'Summary /' : 'สรุป /')
  })
}
