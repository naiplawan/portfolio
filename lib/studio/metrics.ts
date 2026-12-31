import { createSign } from 'node:crypto'
import { readGoogle, searchSite } from './google'
import type { Storage } from './storage'

export type SearchRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }
export type Metrics = {
  google?: Awaited<ReturnType<typeof readGoogle>>['status']
  from: string
  to: string
  search?: { days?: SearchRow[]; pages?: SearchRow[]; terms?: SearchRow[] }
  analytics?: {
    days: [string, number][]
    pages: [string, number][]
    sources: [string, number][]
    leads: number
    users: number
  }
  errors: string[]
}

function day(offset: number) {
  return new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10)
}

async function token(email: string, key: string) {
  const stamp = Math.floor(Date.now() / 1000)
  const url = 'https://oauth2.googleapis.com/token'
  const encode = (data: object) => Buffer.from(JSON.stringify(data)).toString('base64url')
  const payload =
    encode({ alg: 'RS256', typ: 'JWT' }) +
    '.' +
    encode({
      iss: email,
      aud: url,
      iat: stamp,
      exp: stamp + 900,
      scope: 'https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly',
    })
  const signature = createSign('RSA-SHA256').update(payload).sign(key.replaceAll('\\n', '\n'), 'base64url')
  const response = await fetch(url, {
    method: 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: payload + '.' + signature,
    }),
  })
  if (!response.ok) throw new Error('Google')
  const { access_token } = await response.json()
  if (!access_token) throw new Error('Google')
  return access_token as string
}

export async function metrics(store?: Storage): Promise<Metrics> {
  const result: Metrics = { from: day(30), to: day(3), errors: [] }
  const { STUDIO_GOOGLE_EMAIL: email, STUDIO_GOOGLE_KEY: key, STUDIO_GA_PROPERTY: property } = process.env
  const google = store ? await readGoogle(store) : undefined
  result.google = google?.status
  const service = email && key && (!google?.access || property) ? await token(email, key).catch(() => null) : null
  const searchToken = google?.access || service
  if (!searchToken) {
    result.errors.push(email && key ? 'ตรวจบัญชีบริการและกุญแจฝั่งเซิร์ฟเวอร์' : 'ยังไม่เชื่อมบัญชี Google')
    return result
  }
  async function post(bearer: string, url: string, body: object) {
    const res = await fetch(url, {
      method: 'POST',
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
      headers: { Authorization: 'Bearer ' + bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error('Google')
    return res.json()
  }
  const period = { startDate: result.from, endDate: result.to }
  const site = encodeURIComponent(searchSite())
  async function search(dimensions: string[]): Promise<SearchRow[]> {
    if (!searchToken) throw new Error('Search unavailable')
    const data = await post(searchToken, 'https://www.googleapis.com/webmasters/v3/sites/' + site + '/searchAnalytics/query', {
      ...period,
      dimensions,
      rowLimit: 1000,
    })
    return data.rows ?? []
  }
  async function analytics(dimension: string, metric: string, filter?: string): Promise<[string, number][]> {
    if (!service) throw new Error('GA4 unavailable')
    const data = await post(service, 'https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', {
      dateRanges: [period],
      dimensions: dimension ? [{ name: dimension }] : [],
      metrics: [{ name: metric }],
      ...(filter && {
        dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: filter, matchType: 'EXACT' } } },
      }),
      limit: '1000',
    })
    return (data.rows ?? []).map(
      (row: { dimensionValues?: { value: string }[]; metricValues: { value: string }[] }) => [
        row.dimensionValues?.[0]?.value ?? '',
        Number(row.metricValues[0].value),
      ],
    )
  }
  await Promise.all([
    Promise.allSettled([search(['date']), search(['page']), search(['query', 'page'])]).then((reports) => {
      const labels = ['รายวัน', 'หน้าเว็บ', 'คำค้น']
      const fields = ['days', 'pages', 'terms'] as const
      const missing: string[] = []
      reports.forEach((report, index) => {
        if (report.status === 'fulfilled') {
          result.search ??= {}
          result.search[fields[index]] = report.value
        } else missing.push(labels[index])
      })
      if (missing.length === reports.length)
        result.errors.push('อ่าน Search Console ไม่สำเร็จ ตรวจ URL เว็บไซต์ สิทธิ์ และการเปิด API')
      else if (missing.length)
        result.errors.push('โหลดรายงาน Search Console ไม่ครบ ลองโหลดใหม่อีกครั้งสำหรับ ' + missing.join(' และ '))
    }),
    property && /^\d+$/.test(property)
      ? Promise.all([
          analytics('date', 'screenPageViews'),
          analytics('pagePath', 'screenPageViews'),
          analytics('sessionSource', 'sessions'),
          analytics('', 'eventCount', 'generate_lead'),
          analytics('', 'activeUsers'),
        ])
          .then(([days, pages, sources, leads, users]) => {
            result.analytics = {
              days: days.sort(([a], [b]) => a.localeCompare(b)),
              pages,
              sources,
              leads: leads[0]?.[1] ?? 0,
              users: users[0]?.[1] ?? 0,
            }
          })
          .catch(() => result.errors.push('อ่าน GA4 ไม่สำเร็จ ตรวจ Property ID สิทธิ์และการเปิด API'))
      : result.errors.push('ยังไม่ได้ตั้งค่า GA4 Property ID'),
  ])
  return result
}
