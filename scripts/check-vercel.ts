import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

type Target = 'Preview' | 'Production'
type RecordFromGitHub = {
  creator: { login: string } | null
  context?: string
  state?: string
  environment?: string
  environment_url?: string
  sha?: string
  id?: number
}

function list(path: string): RecordFromGitHub[] {
  // The runner supplies its read-only token to gh for this step only.
  const json = execFileSync('gh', ['api', 'repos/{owner}/{repo}/' + path], {
    encoding: 'utf8', timeout: 20_000,
  })
  return JSON.parse(json)
}

function fromVercel(record: RecordFromGitHub) {
  return record.creator?.login === 'vercel[bot]'
}

function succeeded(status: RecordFromGitHub | undefined) {
  if (!status || ['pending', 'queued', 'in_progress'].includes(status.state ?? '')) return false
  if (status.state !== 'success') throw new Error('Vercel reported ' + status.state)
  return true
}

export function deploymentUrl(sha: string, target: Target, get = list) {
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('Expected a full Git commit SHA')

  // GitHub returns newest first. A failed build may only have a commit status.
  const build = get(`commits/${sha}/statuses`).find(row => fromVercel(row) && row.context === 'Vercel')
  if (!succeeded(build)) return

  const deployment = get(`deployments?sha=${sha}&environment=${target}`).find(row =>
    fromVercel(row) && row.sha === sha && row.environment === target)
  if (!deployment?.id) return

  // An inactive status can be posted by GitHub itself after a newer release.
  const [status] = get(`deployments/${deployment.id}/statuses`)
  if (!succeeded(status) || !fromVercel(status) || status.environment !== target) return
  const url = status.environment_url
  if (!url || !/^https:\/\/[a-z0-9-]+\.vercel\.app\/?$/.test(url)) {
    throw new Error('Expected a Vercel deployment URL')
  }
  return url
}

async function check() {
  const target = process.argv[2]
  const sha = process.env.DEPLOY_SHA
  if (!sha || (target !== 'Preview' && target !== 'Production')) {
    throw new Error('Set DEPLOY_SHA and specify Preview or Production')
  }
  const label = `${target} for ${sha.slice(0, 12)}`
  console.log('Waiting for Vercel ' + label)
  const deadline = Date.now() + 5 * 60_000
  while (Date.now() < deadline) {
    const url = deploymentUrl(sha, target)
    if (url) {
      console.log('Verified ' + url)
      if (process.env.GITHUB_STEP_SUMMARY) {
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, `[Vercel ${label}](${url}) passed.\n`)
      }
      return
    }
    await delay(10_000)
  }
  throw new Error('Timed out waiting for Vercel ' + label + '. Check the Git integration and deployment status events.')
}

if (import.meta.main) await check()
