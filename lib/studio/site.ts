import { randomUUID } from 'node:crypto'
import { contentFor, TIMELINE, SITE } from '@/lib/content'
import { readProjects } from '@/lib/content/projects'
import { faqFor } from '@/lib/data/faq-data'
import { photoPath } from '@/lib/data/featured-projects'
import type { Locale } from '@/lib/i18n'
import { snapshot } from './history'
import { liveSite } from '@/lib/journal/live'
import { initialSettings, siteSchema, type Site } from './control'
import { loadCatalog, writeCatalog } from './catalog'
import { configuredStorage, Conflict, type Storage } from './storage'

export function defaults(): Site {
  function translation(locale: Locale) {
    const { home, about, services, booking } = contentFor(locale)
    return { home, about, services, booking, faq: [...faqFor(locale)] }
  }
  return siteSchema.parse({
    contact: SITE,
    en: translation('en'),
    th: translation('th'),
    timeline: TIMELINE,
    projects: readProjects().map((item) => ({ ...item, notes: '' })),
    settings: initialSettings,
  })
}

export async function publishedPhoto(path: string) {
  const site = await liveSite()
  if (!site) return
  const id = [...site.projects, ...site.settings.showcases].find(
    (item) => item.photo && photoPath(item.photo) === path,
  )?.photo
  return id ? ((await configuredStorage()?.images?.read(id)) ?? undefined) : undefined
}

export function validRoutes(site: Site) {
  const base = defaults()
  const keys = (items: { slug: string }[]) =>
    items
      .map((p) => p.slug)
      .sort()
      .join('/')
  return (
    keys(site.projects) === keys(base.projects) &&
    keys(site.en.services.offers) === keys(base.en.services.offers) &&
    keys(site.th.services.offers) === keys(base.th.services.offers) &&
    site.projects.every((p) =>
      base.projects.some((b) => b.slug === p.slug && b.image === p.image && b.githubRepoId === p.githubRepoId),
    ) &&
    new Set(site.settings.slots.map((s) => s.time)).size === site.settings.slots.length
  )
}

export async function saveSite(store: Storage, revision: string | null, next: Site, publish: boolean) {
  const { value, etag } = await loadCatalog(store)
  if ((value.site?.revision ?? null) !== revision) throw new Conflict()
  const published = value.site?.published ?? defaults()
  value.site = {
    revision: randomUUID(),
    ...(publish
      ? { published: next, previous: published }
      : { published, previous: value.site?.previous, draft: next }),
  }
  if (publish) snapshot(value)
  return writeCatalog(store, value, etag)
}
