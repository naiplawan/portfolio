import { afterEach, describe, expect, it, vi } from 'vitest'
import { articleSchema, isArticleLink, linkedService, localize, relatedTo } from '@/lib/journal/model'
import { serialize } from '../client'
import { draftEntry, legacyDrafts, newEntry, validate, type Draft } from '../drafts'

const copy = { title: 'A test', topic: 'Topic', answer: 'An answer', summary: 'Summary',
  measurement: '', caption: '', sections: [{ heading: 'Start', body: 'Body', code: '', language: 'bash' }], links: [] }
const entry = articleSchema.parse({ ...newEntry(), ...copy, tags: ['UX'], th: { ...copy, title: 'บทความทดสอบ' } })
const item: Draft = { id: 'one', original: null, base: null, revision: null, saved: '2026-12-27T14:00:00.000Z', entry, slug: 'hello-world' }

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

describe('drafts and validation', () => {
  it('keeps old incomplete local drafts available without changing browser storage', () => {
    const partial = { ...item, entry: newEntry() }
    localStorage.setItem('journal-studio.v1.one', JSON.stringify(partial))
    localStorage.setItem('journal-studio.v1.bad', '{')
    expect(legacyDrafts()).toHaveLength(1)
    expect(legacyDrafts()[0].entry).toEqual(partial.entry)
    expect(localStorage.length).toBe(2)
    expect(draftEntry.parse(JSON.parse(serialize(partial.entry)))).toEqual(partial.entry)
    vi.stubGlobal('localStorage', undefined)
    expect(legacyDrafts()).toEqual([])
  })

  it('reports each language independently and validates before export for publication', () => {
    const partial = validate({ ...item, entry: newEntry() }, [])
    expect(partial.clean).toBeNull()
    expect(partial.issues.map(i => i.locale)).toEqual(expect.arrayContaining(['en', 'th']))
    expect(validate(item, []).clean).toEqual(entry)
    expect(validate(item, [item]).clean).toBeNull()
    expect(validate({ ...item, base: 'old', original: entry }, [item]).clean).toBeNull()
    const hidden = { ...entry, status: 'draft' as const }
    expect(validate({ ...item, entry: hidden }, []).clean).toBeNull()
    expect(validate({ ...item, base: 'old', original: entry, entry: hidden }, [item]).clean).toEqual(hidden)
    expect(validate({ ...item, base: 'old', original: hidden }, [item]).clean).toEqual(entry)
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

  it('warns about duplicate search copy without blocking publication or comparing the post to itself', () => {
    const other = { slug: 'second', entry: { ...entry, title: '  a   TEST ' } }
    const result = validate(item, [other])
    expect(result.clean).toEqual(entry)
    expect(result.notes).toHaveLength(4)
    expect(result.notes).toContainEqual({ locale: 'en', label: 'ชื่อเรื่องซ้ำกับ second' })
    expect(validate(item, [{ ...other, entry: { ...entry, status: 'draft' } }]).notes).toEqual([])
    expect(validate({ ...item, base: 'old' }, [item]).notes).toEqual([])
    const shared = { ...entry, answer: entry.summary }
    expect(validate({ ...item, entry: shared }, []).notes.map(n => n.locale)).toEqual(['en'])
    const sharing = { title: 'A shared search title', description: 'Search summary' }
    const updated = { ...item, entry: { ...entry, sharing } }
    expect(validate(updated, [other]).notes.some(note => note.locale === 'en')).toBe(false)
    const repeated = { ...other, entry: { ...other.entry, sharing } }
    expect(validate(updated, [repeated]).notes.filter(note => note.sharing)).toHaveLength(2)
  })

  it('applies explicit service links to both languages and preserves a deliberate empty selection', () => {
    const website = { slug: 'business-websites', guides: [item.slug] }
    const app = { slug: 'web-app-development', guides: [] }
    for (const locale of ['th', 'en'] as const) {
      expect(linkedService(localize(item, locale), website)).toBe(true)
      const edited = draftEntry.parse({ ...entry, serviceSlugs: [app.slug] })
      const article = localize({ ...item, entry: edited }, locale)
      expect(linkedService(article, app)).toBe(true)
      expect(linkedService(article, website)).toBe(false)
      expect(linkedService({ ...article, serviceSlugs: [] }, website)).toBe(false)
    }
    for (const invalid of [['../bad'], [app.slug, app.slug], ['']]) {
      expect(articleSchema.safeParse({ ...entry, serviceSlugs: invalid }).success).toBe(false)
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
