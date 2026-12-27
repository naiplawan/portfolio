import { describe, expect, it, vi } from 'vitest'
import { deploymentUrl } from '../check-vercel'

const sha = 'a'.repeat(40)
const creator = { login: 'vercel[bot]' }
const build = { creator, context: 'Vercel', state: 'success' }
const deployment = { creator, id: 42, sha, environment: 'Preview' }
const status = {
  creator, state: 'success', environment: 'Preview',
  environment_url: 'https://portfolio-123.vercel.app',
}

describe('Vercel deployment checks', () => {
  it('checks the commit status, matching deployment and its latest status in order', () => {
    const get = vi.fn().mockReturnValueOnce([build]).mockReturnValueOnce([deployment]).mockReturnValueOnce([status])
    expect(deploymentUrl(sha, 'Preview', get)).toBe(status.environment_url)
    expect(get.mock.calls.flat()).toEqual([
      `commits/${sha}/statuses`,
      `deployments?sha=${sha}&environment=Preview`,
      'deployments/42/statuses',
    ])
  })

  it('rejects a branch name before making a request', () => {
    const get = vi.fn()
    expect(() => deploymentUrl('main', 'Production', get)).toThrow('commit SHA')
    expect(get).not.toHaveBeenCalled()
  })

  it('does not accept another provider or stale success while a new build is pending', () => {
    const get = vi.fn().mockReturnValue([
      { ...build, creator: { login: 'other' } },
      { ...build, state: 'pending' },
      build,
    ])
    expect(deploymentUrl(sha, 'Preview', get)).toBeUndefined()
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('does not mistake a preview or a different commit for the production release', () => {
    const get = vi.fn().mockReturnValueOnce([build]).mockReturnValueOnce([
      deployment, { ...deployment, environment: 'Production', sha: 'b'.repeat(40) },
    ])
    expect(deploymentUrl(sha, 'Production', get)).toBeUndefined()
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('fails promptly when a failed build has no deployment record', () => {
    const get = vi.fn().mockReturnValue([{ ...build, state: 'failure' }, build])
    expect(() => deploymentUrl(sha, 'Preview', get)).toThrow('failure')
  })

  it('rejects an inactive deployment and an unexpected domain', () => {
    for (const invalid of [
      { ...status, state: 'inactive', creator: { login: 'github-actions[bot]' } },
      { ...status, environment_url: 'https://portfolio.vercel.app.example.com' },
    ]) {
      const get = vi.fn().mockReturnValueOnce([build]).mockReturnValueOnce([deployment])
        .mockReturnValueOnce([invalid, status])
      expect(() => deploymentUrl(sha, 'Preview', get)).toThrow()
    }
  })
})
