import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { getProjectArchive } from '@/lib/data/projects-data'
import { formatTimelinePeriod, getTimelineSorted } from '@/lib/data/timeline-data'
import { GITHUB_USERNAME } from '@/lib/github-api'
import { GET as llms } from '@/app/llms.txt/route'
import { SITE } from '@/lib/content'
import ProjectsPage from '@/app/_views/ProjectsPage'

vi.mock('@/lib/data/projects-data', () => ({ getProjectArchive: vi.fn() }))

describe('archive and machine-readable profile', () => {
  it.each(['github', 'fallback'] as const)('explains an empty %s result', async (source) => {
    vi.mocked(getProjectArchive).mockResolvedValue({ source, projects: [] })
    const root = document.createElement('div')
    root.innerHTML = renderToStaticMarkup(await ProjectsPage())
    expect(root.textContent).toContain(source === 'github' ? 'No public repositories' : 'GitHub is temporarily unavailable')
    expect(root.querySelector('a')).toHaveAttribute('href', `https://github.com/${encodeURIComponent(GITHUB_USERNAME)}`)
    const profile = await (await llms()).text()
    expect(profile.includes('GitHub temporarily unavailable')).toBe(source === 'fallback')
    expect(profile).toContain(SITE.email)
    expect(profile).not.toContain('{{email}}')
    for (const entry of getTimelineSorted()) {
      if (entry.type === 'work' || entry.type === 'education') {
        expect(profile).toContain(`${entry.title} at ${entry.organization} (${formatTimelinePeriod(entry)})`)
      }
    }
  })
})
