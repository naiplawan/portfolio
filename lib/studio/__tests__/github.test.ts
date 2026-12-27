// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/studio/route'
import { articleSchema } from '@/lib/journal/model'
import { newEntry } from '../drafts'
import { ContentConflict, proposeArticle, readMain } from '../github'

const copy = { title: 'Demo', topic: 'Test', summary: 'A test', answer: 'Yes', measurement: '', caption: '',
  sections: [{ heading: 'Heading', body: 'A real paragraph.', code: '', language: 'typescript' }], links: [] }
const entry = articleSchema.parse({ ...newEntry(), ...copy, tags: ['Read'], th: { ...copy, title: 'ตัวอย่าง' } })
const doc = { slug: 'test-article', entry }
const file = 'content/journal/test-article.json'
const path = 'repos/naiplawan/portfolio'
const stored = { content: Buffer.from(JSON.stringify(entry)).toString('base64') }

function mockApi(existing = false, canCreatePr = true) {
  return vi.fn(async (url: string, payload?: object) => {
    void payload
    switch (url) {
      case path + '/commits/main': return { sha: 'base', commit: { tree: { sha: 'initial' } } }
      case path + '/contents/content/journal?ref=base': return existing ? [{ path: file }] : []
      case path + '/contents/' + file + '?ref=base': return stored
      case path + '/git/trees': return { sha: 'tree' }
      case path + '/git/commits': return { sha: 'change' }
      case path + '/git/refs': return {}
      case path + '/pulls':
        if (!canCreatePr) throw new Error()
        return { number: 12 }
      default: throw new Error('Unexpected path ' + url)
    }
  })
}

describe('the local GitHub connector', () => {
  it('hydrates both hidden and public articles from main, skipping unrelated files', async () => {
    const entries = [
      { name: 'readme.md', object: { text: 'notes' } },
      { name: 'test-article.json', object: { text: JSON.stringify(entry) } },
      { name: 'hidden.json', object: { text: JSON.stringify({ ...entry, status: 'draft' }) } },
    ]
    const api = vi.fn(async () => ({ data: { repository: { object: { entries } } } }))
    const results = await readMain(api)
    expect(results.map(a => a.slug)).toEqual(['hidden', 'test-article'])
    expect(results[0].entry.status).toBe('draft')
    expect(api).toHaveBeenCalledWith('graphql', { query: expect.stringContaining('main:content/journal') })
  })

  it('proposes a single document on its own branch from an immutable revision', async () => {
    const api = mockApi()
    expect(await proposeArticle(doc, null, api)).toEqual({
      url: 'https://github.com/naiplawan/portfolio/pull/12', created: true,
    })
    const writes = api.mock.calls.filter(call => call[1])
    expect(writes.map(([url]) => url)).toEqual(['git/trees', 'git/commits', 'git/refs', 'pulls'].map(u => path + '/' + u))
    expect(writes[0][1]).toEqual({ base_tree: 'initial',
      tree: [{ type: 'blob', mode: '100644', path: file, content: JSON.stringify(entry, null, 2) + '\n' }] })
    expect(writes[1][1]).toMatchObject({ tree: 'tree', parents: ['base'] })
    const { head } = writes[3][1] as { head: string }
    expect(head).toMatch(/^content\/test-article-[a-f0-9]{8}$/)
    expect(writes[2][1]).toEqual({ ref: 'refs/heads/' + head, sha: 'change' })
    expect(writes[3][1]).toMatchObject({ base: 'main' })
  })

  it('refuses missing, stale, unchanged or duplicate documents before writing', async () => {
    for (const [existing, original] of [[true, null], [false, entry], [true, { ...entry, title: 'stale' }], [true, entry]] as const) {
      const api = mockApi(existing)
      await expect(proposeArticle(doc, original, api)).rejects.toThrow(ContentConflict)
      expect(api.mock.calls.some(call => call[1])).toBe(false)
    }
    const api = mockApi()
    await expect(proposeArticle({ ...doc, slug: '../elsewhere' }, null, api)).rejects.toThrow()
    await expect(proposeArticle({ ...doc, entry: { ...entry, status: 'draft' } }, null, api)).rejects.toThrow()
    expect(api).not.toHaveBeenCalled()
  })

  it('allows archiving with matching originals and returns the real compare link if PR creation fails', async () => {
    const api = mockApi(true, false)
    const result = await proposeArticle({ ...doc, entry: { ...entry, status: 'draft' } }, entry, api)
    expect(result.created).toBe(false)
    expect(result.url).toMatch(/\/compare\/main\.\.\.content\/test-article-.*\?expand=1$/)
    expect(api).toHaveBeenCalledWith(path + '/git/commits', expect.objectContaining({ message: 'docs(journal): hide test-article' }))
  })
})

describe('Studio route access control', () => {
  const origin = 'http://127.0.0.1:3377'
  async function request(overrides: Record<string, string> = {}) {
    const body = JSON.stringify({ action: 'propose', slug: '../file', entry, original: null })
    const headers = {
      'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)), 'x-journal-studio': '1',
      host: '127.0.0.1:3377', origin, 'sec-fetch-site': 'same-origin', ...overrides,
    }
    return (await POST(new Request(origin + '/api/studio', { method: 'POST', headers, body }))).status
  }
  afterEach(() => vi.unstubAllEnvs())

  it('is disabled outside an explicit local session, including when the flag leaks to production', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('JOURNAL_STUDIO', '')
    expect(await request()).toBe(404)
    vi.stubEnv('JOURNAL_STUDIO', '1')
    vi.stubEnv('NODE_ENV', 'production')
    expect(await request()).toBe(404)
  })

  it('rejects foreign hosts, forged forms and invalid updates', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('JOURNAL_STUDIO', '1')
    for (const [name, value] of Object.entries({
      origin: 'https://example.org', host: 'example.org', 'sec-fetch-site': 'cross-site',
      'content-type': 'text/plain', 'x-journal-studio': '',
    })) expect(await request({ [name]: value })).toBe(403)
    expect(await request({ 'content-length': '900000' })).toBe(413)
    expect(await request()).toBe(400)
  })
})
