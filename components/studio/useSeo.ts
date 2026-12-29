import { createContext, useContext, useEffect } from 'react'
import { localPath, type Locale } from '@/lib/i18n'
import type { SearchCopy, SharingIndex } from '@/lib/sharing'
import type { SeoDirectory } from '@/lib/studio/seo-score'
import type { usePageChecks } from './usePageChecks'

type State = {
  pages?: SeoDirectory
  images?: SharingIndex['images']
  error: string
  reload: () => void
  checks: ReturnType<typeof usePageChecks>
  requestIndex: (start: true) => void
}

export const Directory = createContext<State | null>(null)

export function useDirectory() {
  const state = useContext(Directory)
  const request = state?.requestIndex
  useEffect(() => { request?.(true) }, [request])
  if (!state) throw new Error('Missing Studio SEO directory')
  return state
}

export type ScoreInput = { path: string; locale: Locale; text: SearchCopy; published: boolean }

export function useSeoReport({ path, text, locale, published }: ScoreInput) {
  const { pages, images, error, reload } = useDirectory()
  const row = published ? pages?.published.get(path) : undefined
  return {
    row, error, reload, image: images?.[localPath(locale, path)],
    report: pages?.grade(locale, text, row?.path),
    live: row?.scores[locale].score,
  }
}
