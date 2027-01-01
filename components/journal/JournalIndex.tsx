'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react'
import { localPath, type Locale } from '@/lib/i18n'
import type { Summary } from '@/lib/journal/model'
import { articleDate, categories } from '@/lib/journal/options'
import { Illustration } from './Illustration'

type Props = { locale: Locale; articles: Summary[] }

function subscribe(notify: () => void) {
  window.addEventListener('popstate', notify)
  window.addEventListener('journal-filter', notify)
  return () => {
    window.removeEventListener('popstate', notify)
    window.removeEventListener('journal-filter', notify)
  }
}

function update(key?: string, value?: string) {
  const url = new URL(location.href)
  if (key) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  } else {
    for (const filter of ['q', 'category', 'tag']) url.searchParams.delete(filter)
  }
  history.replaceState(null, '', url.pathname + url.search)
  window.dispatchEvent(new Event('journal-filter'))
}

function Post({ post, locale, featured }: { post: Summary; locale: Locale; featured?: boolean }) {
  const th = locale === 'th'
  return <Link prefetch={false} className={featured ? 'j-feature' : 'j-result'} href={localPath(locale, '/journal/' + post.slug)}>
    <Illustration visual={post.visual} thumbnail={!featured} />
    <div className="j-details">
      <div className="j-meta">
        <span>{featured ? (th ? 'บทความแนะนำ' : 'Featured') : categories[post.category][locale]}</span>
        <time dateTime={post.date}>{articleDate(post.date, locale)}</time>
        <span>{post.minutes} {th ? 'นาที' : 'min read'}</span>
      </div>
      <h2>{post.title}</h2>
      <p>{post.summary}</p>
      {featured
        ? <span className="j-read">{th ? 'อ่านบทความ' : 'Read article'} <ArrowRight size={17} /></span>
        : <div className="j-topics">{post.tags.map(tag => <span key={tag}>#{tag}</span>)}</div>}
    </div>
    {!featured && <ArrowUpRight className="j-arrow" size={21} />}
  </Link>
}

export function JournalIndex({ locale, articles }: Props) {
  const params = useSyncExternalStore(subscribe, () => location.search, () => '')
  const url = new URLSearchParams(params)
  const th = locale === 'th'
  const tags = Array.from(new Set(articles.flatMap(p => p.tags))).sort()
  const category = url.get('category') || ''
  const tag = url.get('tag') || ''
  const query = url.get('q') || ''
  const terms = query.toLowerCase().trim().split(/\s+/)
  const active = Boolean(query.trim() || tag || category)
  const lead = !active && (articles.find(p => p.featured) || articles[0])
  const results = articles.filter(p => {
    if (p === lead || (category && p.category !== category) || (tag && !p.tags.includes(tag))) return false
    const haystack = [p.title, p.topic, p.summary, categories[p.category][locale], ...p.tags].join(' ').toLowerCase()
    return terms.every(t => haystack.includes(t))
  })
  return <>
    <div className="j-filters j-enhanced" id="filters">
      <div role="group" aria-label={th ? 'หมวดบทความ' : 'Category'} className="j-tabs">
        {['', ...Object.keys(categories)].map(key =>
          <button key={key} aria-pressed={category === key} onClick={() => update('category', key)}>
            {key ? categories[key as keyof typeof categories][locale] : (th ? 'ทั้งหมด' : 'All')}
          </button>)}
      </div>
      <div className="j-inputs">
        <label><Search size={17} /><input type="search" autoComplete="off" placeholder={th ? 'ค้นหาบทความ' : 'Search articles'}
          aria-label={th ? 'ค้นหาบทความ' : 'Search articles'} value={query} onChange={e => update('q', e.target.value)} /></label>
        <select aria-label={th ? 'เลือกแท็ก' : 'Filter by tag'} value={tag} onChange={e => update('tag', e.target.value)}>
          <option value="">{th ? 'ทุกแท็ก' : 'All tags'}</option>
          {tags.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
    </div>
    {lead && <Post featured post={lead} locale={locale} />}
    <div className="j-count">
      <span aria-live="polite" aria-atomic>{active ? (th ? 'ผลการค้นหา' : 'Results') : (th ? 'บทความทั้งหมด' : 'All articles')} ({results.length + Number(Boolean(lead))})</span>
      {active && <button onClick={() => update()}><X size={16} />{th ? 'ล้างตัวกรอง' : 'Clear filters'}</button>}
    </div>
    <ol className="j-list">{results.map(post => <li key={post.slug}><Post post={post} locale={locale} /></li>)}</ol>
    {!results.length && !lead && <p className="j-empty">{th ? 'ไม่พบบทความ ลองเปลี่ยนคำค้นหรือหมวดที่เลือก' : 'No articles found. Try another search or category.'}</p>}
  </>
}
