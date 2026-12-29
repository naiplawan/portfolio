import { PRODUCTION_URL as production, SITE_URL } from '@/lib/constants'
import { articleSlug } from '@/lib/journal/options'

// This ownership proof is public at /indexnow.txt. It grants no access to Studio.
export const indexNowKey = 'd853f37e62c7fc91fc735020cfa4b45f'

export function articleUpdates(slug: string) {
  if (!articleSlug.test(slug) || slug.length > 86) throw new Error('Invalid article slug')
  return ['/journal/' + slug, '/th/journal/' + slug, '/journal', '/th/journal']
}

/** Send canonical public paths only. The endpoint cannot be selected by a request. */
export async function submitIndexNow(paths: string[]) {
  const unique = [...new Set(paths)]
  const publicPath = /^\/(?:th|(?:th\/)?(?:(?:journal|services|projects)(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?|about|contact|booking))?$/
  if (SITE_URL !== production || !unique.length || unique.length > 10_000 ||
      unique.some(path => !publicPath.test(path))) {
    throw new Error('Expected canonical portfolio URLs')
  }
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(6000),
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: new URL(production).hostname, key: indexNowKey,
      keyLocation: production + '/indexnow.txt', urlList: unique.map(path => production + path),
    }),
  })
  if (![200, 202].includes(response.status)) throw new Error('IndexNow HTTP ' + response.status)
  return response.status
}

export function notifyArticleChange(slug: string) {
  return notifyPages(articleUpdates(slug))
}

export async function notifyPages(paths: string[]) {
  if (process.env.VERCEL_ENV !== 'production' || SITE_URL !== production) return
  try {
    await submitIndexNow(paths)
  } catch {
    // Studio has committed the article. A crawler outage must not turn that into a failed edit.
    console.warn('IndexNow unavailable. The sitemap remains available.')
  }
}
