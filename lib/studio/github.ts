import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { articleSchema, articleSlug, type Document, type Entry } from '@/lib/journal/model'

const repo = 'naiplawan/portfolio'
const endpoint = 'repos/' + repo
const treePath = 'content/journal/'

type Api = (path: string, payload?: object) => Promise<unknown>

/** Only used by the explicitly started, loopback-only authoring server. */
function github(path: string, payload?: object): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const args = ['api', '--hostname', 'github.com', path]
    if (payload) args.push('--method', 'POST', '--input', '-')
    const child = spawn('gh', args, {
      env: { ...process.env, GH_PROMPT_DISABLED: '1' },
      timeout: 22_000, stdio: ['pipe', 'pipe', 'ignore'],
    })
    let json = ''
    child.stdout.setEncoding('utf8').on('data', chunk => { json += chunk })
    child.stdin.on('error', reject)
    child.on('error', reject)
    child.on('close', code => {
      if (code !== 0) return reject(new Error('GitHub request failed'))
      try { resolve(JSON.parse(json)) } catch (e) { reject(e) }
    })
    child.stdin.end(payload ? JSON.stringify(payload) : undefined)
  })
}

interface FileEntry { name: string; object: { text: string } | null }

export async function readMain(api: Api = github) {
  const result = await api('graphql', { query: `query {
    repository(owner:"naiplawan", name:"portfolio") {
      object(expression:"main:content/journal") {
        ... on Tree { entries { name object { ... on Blob { text } } } }
      }
    }
  }` }) as { data: { repository: { object: { entries: FileEntry[] } } } }
  return result.data.repository.object.entries.flatMap(({ name, object }) => {
    if (!name.endsWith('.json') || !object?.text) return []
    const slug = name.slice(0, -5)
    if (!articleSlug.test(slug)) throw new Error('Invalid filename')
    return [{ slug, entry: articleSchema.parse(JSON.parse(object.text)) }]
  }).sort((a, b) => b.entry.date.localeCompare(a.entry.date) || a.slug.localeCompare(b.slug))
}

export class ContentConflict extends Error {}

/** One new branch, one validated file, no writes to main or the developer's working copy. */
export async function proposeArticle(doc: Document, original: Entry | null, api: Api = github) {
  if (!articleSlug.test(doc.slug) || doc.slug.length > 86) throw new Error('Invalid article slug')
  const entry = articleSchema.parse(doc.entry)
  if (!original && entry.status !== 'published') throw new ContentConflict()
  const file = treePath + doc.slug + '.json'
  const head = await api(endpoint + '/commits/main') as { sha: string; commit: { tree: { sha: string } } }
  const directory = await api(endpoint + '/contents/content/journal?ref=' + head.sha) as {path: string}[]
  const exists = directory.some(item => item.path === file)
  if (exists !== Boolean(original)) throw new ContentConflict()
  if (original) {
    const ref = await api(endpoint + '/contents/' + file + '?ref=' + head.sha) as { content: string }
    const current = articleSchema.parse(JSON.parse(Buffer.from(ref.content, 'base64').toString('utf8')))
    if (!isDeepStrictEqual(original, current) || isDeepStrictEqual(entry, current)) throw new ContentConflict()
  }

  const branch = 'content/' + doc.slug + '-' + randomUUID().slice(0, 8)
  const message = 'docs(journal): ' + (entry.status === 'draft' ? 'hide ' : exists ? 'revise ' : 'publish ') + doc.slug
  const tree = await api(endpoint + '/git/trees', {
    base_tree: head.commit.tree.sha,
    tree: [{ path: file, type: 'blob', mode: '100644', content: JSON.stringify(entry, null, 2) + '\n' }],
  }) as { sha: string }
  const commit = await api(endpoint + '/git/commits', {
    message, tree: tree.sha, parents: [head.sha],
  }) as { sha: string }
  await api(endpoint + '/git/refs', { ref: 'refs/heads/' + branch, sha: commit.sha })
  try {
    const pr = await api(endpoint + '/pulls', { title: message, head: branch, base: 'main' }) as { number: number }
    return { url: 'https://github.com/' + repo + '/pull/' + pr.number, created: true }
  } catch {
    return { url: 'https://github.com/' + repo + '/compare/main...' + branch + '?expand=1', created: false }
  }
}
