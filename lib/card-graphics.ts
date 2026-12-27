import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Locale } from './i18n'

// Regenerated cards run in a serverless bundle without the package manager's symlinks.
const fonts = join(process.cwd(), 'app/opengraph-image/fonts')

export async function cardOptions() {
  const [latin, thai] = await Promise.all([
    readFile(join(fonts, 'noto-sans-thai-latin-700-normal.woff')),
    readFile(join(fonts, 'noto-sans-thai-thai-700-normal.woff')),
  ])
  return {
    width: 1200, height: 630,
    fonts: [
      { name: 'Display', data: latin, weight: 700 as const },
      { name: 'Thai', data: thai, weight: 700 as const },
    ],
  }
}

/** Thai words have no spaces. Give the image renderer break opportunities, keeping เว็บแอป together. */
export function cardText(text: string, locale: Locale) {
  if (locale !== 'th') return text
  return [...new Intl.Segmenter('th', { granularity: 'word' }).segment(text)]
    .map(part => part.segment).join('\u200b').replaceAll('เว็บ\u200bแอป', 'เว็บแอป')
}
