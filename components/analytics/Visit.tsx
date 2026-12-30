'use client'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

function referrer() {
  if (!document.referrer) return 'direct'
  const host = new URL(document.referrer).hostname
  if (host === location.hostname) return 'internal'
  if (
    /(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|grok\.com)$/.test(
      host,
    )
  )
    return 'ai'
  if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(host)) return 'search'
  return 'other'
}

export function Visit() {
  const path = usePathname()
  const last = useRef<string | null>(null)
  useEffect(() => {
    if (last.current === path || navigator.doNotTrack === '1' || /^\/(studio|keystatic|api)(\/|$)/.test(path)) return
    const source = last.current ? 'internal' : referrer()
    last.current = path
    void fetch('/api/visit', {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', 'X-Journal-Studio': '1' },
      body: JSON.stringify({ path, source }),
      keepalive: true,
    }).catch(() => {})
  }, [path])
  return null
}
