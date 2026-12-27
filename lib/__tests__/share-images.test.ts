// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { mainCard, mainCardParams, articleCard } from '@/lib/share-images'
import { getArticles } from '@/lib/content/journal'
import { contentFor } from '@/lib/content'
import { SEO_PAGE_PATHS } from '@/lib/content/schemas'
import { pageTitle } from '@/lib/page-title'
import { homeMetadata, pageSeo } from '@/lib/seo'
import { siteManifest } from '@/lib/manifest'
import { localPath, langTag } from '@/lib/i18n'
import { PROFESSIONAL_INFO } from '@/lib/constants'

describe('localized sharing', () => {
  it('uses one static preview per language and main page, including the original English home URL', () => {
    const generated = mainCardParams().map(({ locale, section }) => '/opengraph-image/' + locale + '/' + section)
    const paths: string[] = []
    for (const locale of ['en', 'th'] as const) {
      for (const path of ['/', ...SEO_PAGE_PATHS] as const) {
        const card = mainCard(path, locale)
        const metadata = path === '/' ? homeMetadata(locale) : pageSeo(path, locale)
        expect(card.alt).toContain(card.title)
        if (locale === 'th') expect(card.title).toMatch(/[ก-๙]/)
        expect(metadata.openGraph?.images).toEqual([
          { url: card.url, width: 1200, height: 630, type: 'image/png', alt: card.alt },
        ])
        expect(metadata.twitter?.images).toEqual([expect.objectContaining({ url: card.url, alt: card.alt })])
        expect(metadata.openGraph?.title).toEqual(metadata.twitter?.title)
        expect(metadata.openGraph?.description).toBe(metadata.description)
        expect(metadata.twitter?.description).toBe(metadata.description)
        expect(metadata.openGraph?.url).toBe(localPath(locale, path))
        expect(metadata.manifest).toBeUndefined() // supplied once by the root layout
        paths.push(card.url)
      }
    }
    expect(new Set(paths).size).toBe(paths.length)
    expect(mainCard('/', 'en').url).toBe('/opengraph-image')
    expect([...generated, '/opengraph-image'].sort()).toEqual(paths.sort())
  })

  it('updates the article image URL only for changes visible on the card', () => {
    const post = getArticles('en')[0]
    const url = (overrides: Partial<typeof post>) => articleCard({ ...post, ...overrides }, 'en').url
    expect(url({})).toMatch(/^\/journal-card\/en\/[a-z0-9-]+\?v=[0-9a-f]{12}$/)
    expect(url({})).toBe(url({ summary: 'New description', updated: '2026-12-28' }))
    expect(url({})).not.toBe(url({ title: post.title + ' updated' }))
    expect(url({})).not.toBe(url({ tags: ['New'] }))
    expect(url({})).not.toBe(url({ date: '2000-01-01' }))
    expect(articleCard(post, 'th').url).toContain('/journal-card/th/')
    expect(url({ tags: ['One', 'Two', 'Three'] })).toBe(url({ tags: ['One', 'Two', 'Three', 'Hidden'] }))
  })

  it('keeps long original titles intact and budgets the optional author suffix', () => {
    expect(pageTitle('Web development')).toBe('Web development | ' + PROFESSIONAL_INFO.name)
    for (const length of [54, 92, 126]) expect(pageTitle('x'.repeat(length))).toBe('x'.repeat(length))
  })

  it('opens the saved site and its shortcuts in the chosen language', async () => {
    for (const locale of ['en', 'th'] as const) {
      const response = siteManifest(locale)
      expect(response.headers.get('Content-Language')).toBe(langTag[locale])
      expect(response.headers.get('Content-Type')).toContain('application/manifest+json')
      const manifest = await response.json()
      expect(manifest).toMatchObject({
        id: '/', lang: langTag[locale], start_url: localPath(locale, '/'),
        description: contentFor(locale).seo.manifestDescription,
      })
      expect(manifest.shortcuts.map((s: { url: string }) => s.url)).toEqual(
        ['/projects', '/contact'].map(path => localPath(locale, path)))
    }
  })
})
