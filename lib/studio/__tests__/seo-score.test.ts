// @vitest-environment node
import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { seedDocuments } from '@/lib/content/journal'
import { sitePages } from '@/lib/share-pages'
import { articleCopy, displayCopy, emptyPair, type PageRecord } from '@/lib/sharing'
import { seedCatalog } from '../catalog'
import { seoDirectory } from '../seo-score'

const { grade } = seoDirectory([], undefined, [])
const title = 'Accessible forms for the web'
const description = 'Learn how to give every form field a useful name and provide clear feedback when something goes wrong.'
const base = { title, description }
const [home, other] = sitePages()
const post = seedCatalog([seedDocuments().find(d => d.entry.status === 'published')!]).articles[0]

function record(path: string): PageRecord {
  return { path, revision: randomUUID(), published: emptyPair(), changed: new Date().toISOString() }
}

describe('Studio editorial SEO score', () => {
  it('scores two fields independently and gives no points for absent or symbol-only copy', () => {
    expect(grade('en', base)).toMatchObject({ score: 100, issues: [] })
    const blank = grade('en', { title: ' 🌱 ', description: ' \u200b … ' })
    expect(blank.score).toBe(0)
    expect(blank.issues.map(c => c.field)).toEqual(['title', 'description'])
    expect(grade('en', { title, description: '' }).score).toBe(50)
    expect(grade('en', { title: '', description }).score).toBe(50)
    expect(grade('th', articleCopy({ title: ' ', summary: '' })).score).toBe(0)
  })

  it.each([
    [9, 39, 80], [10, 40, 90], [19, 79, 90], [20, 80, 100],
    [60, 160, 100], [61, 161, 90], [75, 200, 90], [76, 201, 80],
  ])('weights visible lengths %i and %i with partial credit', (t, d, score) => {
    const result = grade('th', { title: 'นี้'.repeat(t), description: 'ที่'.repeat(d) })
    expect(result.score).toBe(score)
    expect(result.hints.title).toContain(t + ' ตัวอักษร')
    expect(result.hints.description).toContain(d + ' ตัวอักษร')
    expect(result.checks.reduce((sum, c) => sum + c.max, 0)).toBe(100)
  })

  it('separates script, generic text, and repetition from length and uniqueness', () => {
    expect(grade('th', base).score).toBe(90)
    expect(grade('en', { ...base, title: 'Home | Rachaphol Plookaom' }).score).toBe(80)
    expect(grade('th', home.th).issues.filter(c => c.field === 'title')).toEqual([])
    expect(grade('en', { title: title + ' | Rachaphol Plookaom', description: title }).issues)
      .toContainEqual(expect.objectContaining({ field: 'description', max: 20, points: 0 }))
    expect(grade('en', { title: 'เรื่องของเรา | Rachaphol Plookaom', description }).score).toBe(95)
  })

  it('compares the final title and description across sections and articles, excluding only the current URL', () => {
    const a = record(home.path)
    a.published.en = { ...base, title: 'Accessible cafés for the web' }
    const b = record(other.path)
    b.published.th = a.published.en
    const copy = { title: 'ACCESSIBLE  cafe\u0301s \u200bFOR THE WEB ', description: description.toUpperCase() }
    const doc = { ...post, entry: { ...post.entry, sharing: copy } }
    const path = '/journal/' + post.slug
    const directory = seoDirectory([home, other], [a, b], [doc])
    const article = directory.published.get(path)!
    expect(article.scores.en.score).toBe(70)
    expect(article.scores.en.issues.every(c => c.detail.includes('ซ้ำกับ / '))).toBe(true)
    expect(directory.published.get('/')!.scores.en.issues[0].detail).toContain(path)
    expect(directory.grade('en', base, path).score).toBe(85)
    expect(directory.grade('th', a.published.en as typeof base, other.path).score).toBe(90)
    expect(directory.grade('th', copy).issues.some(c => c.detail.includes('/th' + other.path))).toBe(true)
    expect(directory.grade('en', { ...base, description: description + ' More.' }, path).score).toBe(100)
  })

  it('uses published overrides and defaults, leaves out hidden and trashed work, and ignores OG-only changes', () => {
    const a = record(home.path)
    a.published.en = { title, description: ' ', socialTitle: 'A social title', socialDescription: 'Social copy' }
    a.draft = { ...emptyPair(), en: base }
    const trashed = { ...post, trashed: new Date().toISOString(), entry: { ...post.entry, sharing: base } }
    const hidden = { ...post, slug: 'hidden', entry: { ...post.entry, status: 'draft' as const, sharing: base } }
    const directory = seoDirectory([home], [a], [trashed, hidden])
    expect(directory.rows).toHaveLength(1)
    expect(directory.rows[0].en).toMatchObject({ title, description: home.en.description })
    expect(directory.grade('en', base, '/').score).toBe(100)
    expect(directory.grade('en', base).score).toBe(85)
    const clean = directory.grade('en', displayCopy(home.en, { title }), '/')
    expect(directory.rows[0].scores.en).toEqual(clean)
    expect(directory.grade('en', { title: 'New title for article drafts', description }).score).toBe(100)
  })
})
