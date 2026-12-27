import { z } from 'zod'

// Only the public verification value is persisted. Never insert supplied HTML into the page.
const google = z.string().regex(/^(?:[a-zA-Z0-9_-]{20,128})?$/)
const bing = z.string().regex(/^(?:[a-fA-F0-9]{32})?$/)
export const proofValues = z.object({ google, bing })
export const proofSchema = proofValues.extend({ revision: z.uuid() })
export const proofRequest = proofValues.extend({
  action: z.literal('verifySite'), revision: z.uuid().nullable(), current: z.string().min(1).max(256),
}).strict()
export type ProofRequest = z.infer<typeof proofRequest>
export type Verification = z.infer<typeof proofSchema>

export function verificationValue(provider: 'google' | 'bing', input: string): string | null {
  const tag = input.trim()
  const name = provider === 'google' ? 'google-site-verification' : 'msvalidate.01'
  const match = /^<meta\s+name=["']([^"']+)["']\s+content=["']([a-zA-Z0-9_-]+)["']\s*\/?>$/i.exec(tag)
  if (match && match[1].toLowerCase() !== name) return null
  const parsed = proofValues.shape[provider].safeParse(match?.[2] ?? tag)
  return parsed.success ? parsed.data : null
}
