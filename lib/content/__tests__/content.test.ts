// @vitest-environment node
import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { createReader } from '@keystatic/core/reader'
import { imageSize } from 'image-size'
import { describe, expect, it } from 'vitest'
import config from '@/keystatic.config'
import { pageSeo } from '@/lib/seo'
import { contentFor, TIMELINE } from '..'
import { getArticles } from '../journal'
import { readProjects } from '../projects'
import {
  SEO_PAGE_PATHS,
  archiveSchema,
  aboutSchema,
  articleSchema,
  bookingSchema,
  faqSchema,
  homeSchema,
  projectOverridesSchema,
  projectSchema,
  seoSchema,
  servicesSchema,
  siteSchema,
  timelineSchema,
} from '../schemas'

const PROJECTS = readProjects()
const root = path.resolve(import.meta.dirname, '../../..')
const reader = createReader(root, config)
const readJson = (file: string) => JSON.parse(readFileSync(path.join(root, 'content', file), 'utf8'))

const singletons = {
  site: siteSchema,
  seo: seoSchema,
  faq: faqSchema,
  projectOverrides: projectOverridesSchema,
  home: homeSchema,
  about: aboutSchema,
  timeline: timelineSchema,
  services: servicesSchema,
  booking: bookingSchema,
  archiveTh: archiveSchema,
  homeTh: homeSchema,
  aboutTh: aboutSchema,
  servicesTh: servicesSchema,
  bookingTh: bookingSchema,
  seoTh: seoSchema,
  faqTh: faqSchema,
} as const
type SingletonKey = keyof typeof singletons

/** Keystatic omits empty optional values on save but reads them back as `null`. */
const withoutNulls = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(withoutNulls)
    : value && typeof value === 'object'
      ? Object.fromEntries(
          Object.entries(value)
            .filter(([, entry]) => entry !== null)
            .map(([key, entry]) => [key, withoutNulls(entry)])
        )
      : value

/** Keystatic file name for each singleton key. */
const fileName = (key: string) => key.endsWith('Th') ? `th/${key.slice(0, -2)}.json` : `${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}.json`

/** Large screenshots slow the home page; resize before uploading. */
const MAX_IMAGE_BYTES = 600 * 1024

describe('content', () => {
  it.each(Object.keys(singletons) as SingletonKey[])(
    '%s passes the site schema and matches what Keystatic reads',
    async (key) => {
      const file = readJson(fileName(key))
      expect(() => singletons[key].parse(file)).not.toThrow()
      // readOrThrow validates against the Keystatic schema; equality catches the two schemas drifting apart
      expect(withoutNulls(await reader.singletons[key].readOrThrow())).toEqual(withoutNulls(file))
    }
  )

  it('covers every Keystatic singleton and collection', () => {
    expect(Object.keys(config.singletons ?? {}).sort()).toEqual(Object.keys(singletons).sort())
    expect(Object.keys(config.collections ?? {}).sort()).toEqual(['journal', 'projects'])
  })

  it('validates every journal entry in both languages and the editor', async () => {
    const articles = getArticles('en')
    expect(articles.length).toBeGreaterThan(0)
    expect(getArticles('th').map(a => a.slug)).toEqual(articles.map(a => a.slug))
    const published: string[] = []
    for (const slug of await reader.collections.journal.list()) {
      const json = readJson('journal/' + slug + '.json')
      const parsed = articleSchema.parse(json)
      if (parsed.status === 'published') published.push(slug)
      expect(withoutNulls(await reader.collections.journal.readOrThrow(slug))).toEqual(withoutNulls(json))
      for (const copy of [parsed, parsed.th]) {
        expect(Boolean(copy.measurement)).toBe(Boolean(copy.caption))
        expect(new Set(copy.sections.map(s => s.heading)).size).toBe(copy.sections.length)
      }
    }
    expect(published.sort()).toEqual(articles.map(a => a.slug).sort())
  })

  it.each(SEO_PAGE_PATHS)('builds metadata for %s', (pagePath) => {
    const metadata = pageSeo(pagePath)
    expect(metadata.alternates?.canonical).toBe(pagePath)
    expect(metadata.description).toBeTruthy()
    const thai = pageSeo(pagePath, 'th')
    expect(thai.alternates?.canonical).toBe('/th' + pagePath)
    expect(thai.alternates?.languages).toEqual(metadata.alternates?.languages)
    expect(thai.description).toMatch(/[ก-๙]/)
  })

  const SERVICES = contentFor('en').services
  const internalLinks = (['en', 'th'] as const).flatMap(locale => {
    const { home: HOME, services: SERVICES } = contentFor(locale)
    return [
      ...HOME.capabilities.map(({ name, href }) => [`home capability "${name}"`, href] as const),
      ...SERVICES.offers.map(({ title, exampleHref }) => [`service "${title}"`, exampleHref] as const),
    ]
  })

  it.each(internalLinks)('%s links to something that exists (%s)', (_label, href) => {
    const caseStudy = href.match(/^\/?#project-(.+)$/)
    const timelineEntry = href.match(/^\/about#(.+)$/)
    if (caseStudy) {
      const slugs = PROJECTS.filter((project) => project.showOnHome && project.caseStudy.discriminant).map((project) => project.slug)
      expect(slugs).toContain(caseStudy[1])
    } else if (timelineEntry) {
      expect(TIMELINE.items.map((item) => item.id)).toContain(timelineEntry[1])
    } else if (href.startsWith('/projects/')) {
      expect(PROJECTS.map(item => item.slug)).toContain(href.slice('/projects/'.length))
    } else if (href.startsWith('/services/')) {
      expect(SERVICES.offers.map(item => item.slug)).toContain(href.slice('/services/'.length))
    } else if (href.startsWith('/journal/')) {
      expect(getArticles('en').map(item => item.slug)).toContain(href.slice('/journal/'.length))
    } else {
      if (href.startsWith('https://')) expect(new URL(href).protocol).toBe('https:')
      else expect(['/', ...SEO_PAGE_PATHS]).toContain(href)
    }
  })

  it('rejects unknown paths and case study fragments on the wrong page', () => {
    const withLink = (exampleHref: string) => ({
      ...SERVICES, offers: [{ ...SERVICES.offers[0], exampleHref }],
    })
    expect(servicesSchema.safeParse(withLink('/typo')).success).toBe(false)
    expect(servicesSchema.safeParse(withLink('#project-demo')).success).toBe(false)
    expect(servicesSchema.safeParse(withLink('/#project-demo')).success).toBe(true)
    expect(servicesSchema.safeParse(withLink('https://example.org')).success).toBe(true)
  })

  it('allows an ongoing role and rejects invalid or reversed dates', () => {
    const entry = { ...TIMELINE.items[0], date: '2025-01' }
    const valid = (endDate: string) => timelineSchema.safeParse({ items: [{ ...entry, endDate }] }).success
    expect(valid('')).toBe(true)
    expect(valid('2025-01')).toBe(true)
    expect(valid('2025-13')).toBe(false)
    expect(valid('2024-12')).toBe(false)
  })

  it('uses unique GitHub repository names and identifiers for curated projects', () => {
    const names = PROJECTS.map((project) => project.githubUrl.toLowerCase().replace(/\/$/, ''))
    expect(new Set(names).size).toBe(PROJECTS.length)
    expect(new Set(PROJECTS.map(({ githubRepoId }) => githubRepoId)).size).toBe(PROJECTS.length)
  })

  it('requires details for featured work and context for published measurements', () => {
    const project = { ...PROJECTS[0], caseStudy: { discriminant: false } }
    expect(projectSchema.safeParse({ ...project, showOnHome: true }).success).toBe(false)
    expect(projectSchema.safeParse({ ...project, showOnHome: false }).success).toBe(true)
    const article = readJson('journal/' + getArticles('en')[0].slug + '.json')
    expect(articleSchema.safeParse({ ...article, measurement: '10%', caption: '' }).success).toBe(false)
    const th = { ...article.th, measurement: '', caption: 'จำนวนหน้า' }
    expect(articleSchema.safeParse({ ...article, th }).success).toBe(false)
    expect(articleSchema.safeParse({ ...article, measurement: '', caption: '' }).success).toBe(true)
  })

  it('loads every project file', async () => {
    expect((await reader.collections.projects.list()).sort()).toEqual(PROJECTS.map((project) => project.slug).sort())
  })

  describe.each(PROJECTS.map((project) => [project.slug, project] as const))('project %s', (slug, project) => {
    const file = path.join(root, 'public', project.image)

    it('passes the site schema and matches what Keystatic reads', async () => {
      const json = readJson(`projects/${slug}.json`)
      expect(() => projectSchema.parse(json)).not.toThrow()
      expect(withoutNulls(await reader.collections.projects.readOrThrow(slug))).toEqual(withoutNulls(json))
    })

    it('keeps its screenshot in the folder Keystatic uses for the slug', () => {
      expect(path.dirname(project.image)).toBe(`/assets/projects/${slug}`)
    })

    it('has a screenshot under the size budget', () => {
      expect(statSync(file).size).toBeLessThanOrEqual(MAX_IMAGE_BYTES)
    })

    it('has a decodable screenshot and accurate case study dimensions', () => {
      const { width, height } = imageSize(readFileSync(file))
      expect(width).toBeGreaterThan(0)
      expect(height).toBeGreaterThan(0)
      if (!project.caseStudy.discriminant) return
      expect({ width, height }).toEqual({
        width: project.caseStudy.value.screenshotWidth,
        height: project.caseStudy.value.screenshotHeight,
      })
    })
  })
})
