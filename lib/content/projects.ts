import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { projectSchema, SLUG_PATTERN } from './schemas'

const DIRECTORY = path.join(process.cwd(), 'content', 'projects')

/**
 * Read at render time so the next local preview sees saves, additions and
 * deletions made by Keystatic. Production pages use Next's static/ISR cache.
 */
export function readProjects() {
  return readdirSync(DIRECTORY)
    .filter((file) => file.endsWith('.json'))
    .map((file) => {
      const slug = file.slice(0, -'.json'.length)
      if (!SLUG_PATTERN.test(slug)) throw new Error(`Invalid project filename: ${file}`)
      const result = projectSchema.safeParse(JSON.parse(readFileSync(path.join(DIRECTORY, file), 'utf8')))
      if (!result.success) throw new Error(`content/projects/${file}\n${z.prettifyError(result.error)}`)
      return { slug, ...result.data }
    })
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug))
}

export type CuratedItem = ReturnType<typeof readProjects>[number]
