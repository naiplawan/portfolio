// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from '../route'
import { githubAPI, GITHUB_USERNAME, type GitHubRepo } from '@/lib/github-api'
import { getCuratedProjects } from '@/lib/data/featured-projects'
import { fetchProjectsFromGitHub, getProjectsWithFallback } from '@/lib/utils/github-sync'

const repo = (name: string, owner = GITHUB_USERNAME): GitHubRepo => ({
  id: 7, name, full_name: `${owner}/${name}`, owner: { login: owner },
  description: 'Example', stargazers_count: 1, forks_count: 0, language: 'JavaScript',
  updated_at: '2026-12-10T13:25:45Z', created_at: '2025-01-01T00:15:00Z', pushed_at: null,
  html_url: `https://github.com/${owner}/${name}`, homepage: null, topics: ['frontend'],
  fork: false, archived: false, has_wiki: false, has_pages: false,
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('GitHub project archive', () => {
  it('keeps both repositories when one has a bad optional homepage and uses the UTC creation year', async () => {
    const records = [
      { ...repo('example-one'), homepage: 'example.org' },
      { ...repo('example-two'), id: 8, homepage: 'https://example.org' },
    ]
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(records)))
    const response = await GET()
    expect(response.headers.get('cache-control')).toContain('s-maxage=3600')
    const { projects, source } = await response.json()
    expect(source).toBe('github')
    expect(projects).toHaveLength(2)
    expect(projects[0]).not.toHaveProperty('liveUrl')
    expect(projects[0].completedYear).toBe(2025)
    expect(projects[1].liveUrl).toBe('https://example.org')
  })

  it('keeps a successful empty result empty', async () => {
    vi.spyOn(githubAPI, 'getUserRepos').mockResolvedValue([])
    expect(await (await GET()).json()).toEqual({ projects: [], source: 'github' })
  })

  it('marks outages, avoids caching the fallback and recovers on the next request', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fetchRepos = vi.spyOn(githubAPI, 'getUserRepos')
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValueOnce([repo('example')])
    const response = await GET()
    const local = getCuratedProjects().filter(({ githubUrl }) =>
      githubUrl.toLowerCase().startsWith(`https://github.com/${GITHUB_USERNAME.toLowerCase()}/`))
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({ projects: local, source: 'fallback' })
    expect(fetchRepos).toHaveBeenCalledTimes(1)
    expect((await (await GET()).json()).source).toBe('github')
  })

  it('uses the requested account and does not re-fetch a filtered empty list', async () => {
    const request = vi.fn().mockResolvedValue(Response.json([repo('public', 'example')]))
    vi.stubGlobal('fetch', request)
    await expect(getProjectsWithFallback('example', { minStars: 10 })).resolves
      .toEqual({ projects: [], source: 'github' })
    expect(request).toHaveBeenCalledTimes(1)
    expect(request.mock.calls[0][0]).toContain('/users/example/repos?')
  })

  it('preserves owner, topic, star and fork filters and sorts by stars', async () => {
    vi.spyOn(githubAPI, 'getUserRepos').mockResolvedValue([
      repo('low'), { ...repo('popular'), stargazers_count: 12 }, repo('other', 'different-account'),
      { ...repo('fork'), fork: true }, { ...repo('hidden'), topics: ['exclude'] },
    ])
    const hits = await fetchProjectsFromGitHub(GITHUB_USERNAME, { sortBy: 'stars', excludeTopics: ['exclude'] })
    expect(hits.map(({ title }) => title)).toEqual(['Popular', 'Low'])
    const none = await fetchProjectsFromGitHub(GITHUB_USERNAME, { onlyTopics: ['api'] })
    expect(none).toEqual([])
  })
})
