import { afterEach, describe, expect, it, vi } from 'vitest'
import { articleSchema, isArticleLink, localize, relatedTo } from '@/lib/journal/model'
import { draftEntry, loadDrafts, newEntry, persist, serialize, validate, type Draft } from '../drafts'

const copy = { title: 'A test', topic: 'Topic', answer: 'An answer', summary: 'Summary',
  measurement: '', caption: '', sections: [{ heading: 'Start', body: 'Body', code: '', language: 'bash' }], links: [] }
const entry = articleSchema.parse({ ...newEntry(), ...copy, tags: ['UX'], th: { ...copy, title: 'บทความทดสอบ' } })
const item: Draft = { id: 'one', original: null, saved: '2026-12-27T14:00:00.000Z', entry, slug: 'hello-world' }

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

describe('drafts and validation', () => {
  it('saves separate partial drafts, restores the latest first and deletes only the selected one', () => {
    const partial = { ...item, entry: newEntry() }
    const second = { ...item, id: 'two', saved: '2026-12-27T14:05:00.000Z' }
    expect(persist(partial)).toBe(true)
    expect(persist(second)).toBe(true)
    expect(loadDrafts()).toEqual({ items: [second, partial], failed: false })
    expect(persist(second, true)).toBe(true)
    expect(loadDrafts().items).toEqual([partial])
    expect(draftEntry.parse(JSON.parse(serialize(partial.entry)))).toEqual(partial.entry)
  })

  it('reports damaged and unavailable storage without losing the other draft', () => {
    persist(item)
    localStorage.setItem('journal-studio.v1.broken', '{')
    expect(loadDrafts()).toEqual({ items: [item], failed: true })
    vi.stubGlobal('localStorage', undefined)
    expect(loadDrafts().failed).toBe(true)
    expect(persist(item)).toBe(false)
  })

  it('reports each language independently and validates before export for publication', () => {
    const partial = validate({ ...item, entry: newEntry() }, [])
    expect(partial.clean).toBeNull()
    expect(partial.issues.map(i => i.locale)).toEqual(expect.arrayContaining(['en', 'th']))
    expect(validate(item, []).clean).toEqual(entry)
    expect(validate(item, [item]).clean).toBeNull()
    expect(validate({ ...item, original: entry }, [item]).clean).toBeNull()
    const hidden = { ...entry, status: 'draft' as const }
    expect(validate({ ...item, entry: hidden }, []).clean).toBeNull()
    expect(validate({ ...item, original: entry, entry: hidden }, [item]).clean).toEqual(hidden)
    expect(validate({ ...item, original: hidden }, [item]).clean).toEqual(entry)
  })

  it('refuses path traversal, inconsistent dates, duplicate tags and duplicate headings', () => {
    for (const slug of ['../config', '/hello', 'a--b', 'x'.repeat(87), '']) {
      expect(validate({ ...item, slug }, []).clean).toBeNull()
    }
    for (const patch of [{ tags: ['UX', ' ux '] }, { updated: '1988-05-08' },
      { sections: [...entry.sections, ...entry.sections] }]) {
      expect(articleSchema.safeParse({ ...entry, ...patch }).success).toBe(false)
    }
  })

  it('permits relative public paths and HTTPS references, including in incomplete previews', () => {
    for (const href of ['/projects/perd-wai#playground', '/', '/journal/hello', 'https://example.com/a?name=x&y=1']) {
      expect(isArticleLink(href)).toBe(true)
    }
    for (const href of ['javascript:alert(1)', '//example.com', '/\\elsewhere', '/th/contact', '/../../', 'https://',
      'http://example.com', 'https://user:pass@example.com', 'data:text/html,test']) {
      expect(isArticleLink(href)).toBe(false)
      expect(articleSchema.safeParse({ ...entry, links: [{ label: 'test', href }] }).success).toBe(false)
    }
  })

  it('uses the requested copy and ranks related posts by shared subjects', () => {
    const current = localize(item, 'th')
    expect(current.title).toBe(entry.th.title)
    expect(current.minutes).toBeGreaterThanOrEqual(1)
    const other = { ...current, slug: 'same-category', tags: ['News'] }
    const similar = { ...current, slug: 'also-ux', category: 'notes' as const, tags: ['ux'] }
    expect(relatedTo(current, [current, other, similar])).toEqual([similar, other])
  })
})
