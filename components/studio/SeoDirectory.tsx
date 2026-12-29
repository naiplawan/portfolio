import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { SharingIndex } from '@/lib/sharing'
import type { Catalog } from '@/lib/studio/catalog'
import { errorMessage, studioAction, StudioError } from '@/lib/studio/client'
import { seoDirectory } from '@/lib/studio/seo-score'
import { Directory } from './useSeo'
import { usePageChecks } from './usePageChecks'

// Both entry points (the article editor and the SEO library) use the same public
// defaults, including pages outside the current filter. No requests on typing.
export function SeoProvider({ catalog, expired, children }: {
  catalog: Catalog; expired: () => void; children: ReactNode
}) {
  const [index, setIndex] = useState<SharingIndex>()
  const [needed, requestIndex] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const checks = usePageChecks(index?.images)
  useEffect(() => {
    if (!needed) return
    let stopped = false
    studioAction<SharingIndex>({ action: 'pages' }).then(data => {
      if (!stopped) setIndex(data)
    }).catch(e => {
      if (stopped) return
      if (e instanceof StudioError && e.status === 401) expired()
      setError(errorMessage(e))
    })
    return () => { stopped = true }
  }, [version, expired, needed])
  const pages = useMemo(() => index && seoDirectory(index.pages, catalog.pages, catalog.articles),
    [index, catalog.pages, catalog.articles])
  function reload() {
    checks.reset()
    setError('')
    setIndex(undefined)
    setVersion(n => n + 1)
  }
  return <Directory value={{ pages, images: index?.images, error, reload, checks, requestIndex }}>{children}</Directory>
}
