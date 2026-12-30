import { sitePages } from '@/lib/share-pages'
import type { Catalog } from './catalog'
import { seoDirectory } from './seo-score'

export function snapshot(value: Catalog, now = new Date()) {
  const date = now.toISOString()
  const { rows } = seoDirectory(sitePages(value.site?.published), value.pages, value.articles)
  const scores = rows.map(({ path, scores }) => ({ date, path, th: scores.th.score, en: scores.en.score }))
  value.history = [
    ...scores,
    ...(value.history ?? []).filter((row) => row.date.slice(0, 10) !== date.slice(0, 10)),
  ].slice(0, 3000)
}
