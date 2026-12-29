import { useEffect, useRef, useState } from 'react'
import { localPath, type Locale } from '@/lib/i18n'
import type { SharingIndex } from '@/lib/sharing'
import { auditPublished, type LiveAudit } from '@/lib/studio/seo-live'
import type { SeoPage } from '@/lib/studio/seo-score'

type Result = { audit: LiveAudit; error?: never } | { audit?: never; error: string }
type Progress = { done: number; total: number; locale: Locale }

export function checkSummary(result?: Result) {
  if (!result) return
  if (!result.audit) return { ok: false, text: 'ตรวจไม่ได้' }
  const { checks } = result.audit
  const passed = checks.filter(c => c.ok).length
  return { ok: passed === checks.length, text: passed + '/' + checks.length }
}

async function inspect(page: SeoPage, locale: Locale, image: string, job: AbortSignal): Promise<Result> {
  const task = new AbortController()
  const stop = () => task.abort()
  job.addEventListener('abort', stop)
  const timeout = window.setTimeout(() => task.abort('timeout'), 15_000)
  try {
    return { audit: await auditPublished(page, locale, image, task.signal) }
  } catch (error) {
    return { error: task.signal.reason === 'timeout' ? 'หน้าเว็บใช้เวลาตอบนานเกินไป ลองตรวจอีกครั้ง' :
      error instanceof Error && !(error instanceof TypeError) ? error.message : 'เชื่อมต่อเว็บไม่ได้ ตรวจเครือข่ายแล้วลองอีกครั้ง' }
  } finally {
    window.clearTimeout(timeout)
    job.removeEventListener('abort', stop)
  }
}

// Keep checks in memory for this Studio visit. Freeze the user's selection when
// they click, and use at most two requests at once, even for the entire library.
export function usePageChecks(images?: SharingIndex['images']) {
  const job = useRef<AbortController | null>(null)
  const [results, setResults] = useState<Record<string, Result>>({})
  const [progress, setProgress] = useState<Progress>()
  useEffect(() => () => job.current?.abort(), [])

  function stop() {
    job.current?.abort()
    job.current = null
    setProgress(undefined)
  }

  async function run(rows: SeoPage[], locale: Locale) {
    if (!images || !rows.length || job.current) return
    const controller = new AbortController()
    job.current = controller
    const queue = rows.slice()
    setProgress({ done: 0, total: queue.length, locale })
    async function worker() {
      while (queue.length && !controller.signal.aborted) {
        const page = queue.shift()!
        const path = localPath(locale, page.path)
        const result = await inspect(page, locale, images![path], controller.signal)
        if (controller.signal.aborted) return
        setResults(current => ({ ...current, [path]: result }))
        setProgress(current => current && { ...current, done: current.done + 1 })
      }
    }
    await Promise.all([worker(), worker()])
    if (!controller.signal.aborted) stop()
  }
  return { results, progress, run, stop, reset: () => { stop(); setResults({}) } }
}
