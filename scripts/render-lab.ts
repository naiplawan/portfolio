/** Regenerate the transparent, no-WebGL versions of the live diorama. */
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { build } from 'vite'
import { shots } from '../components/lab/shots'

const result = await build({
  configFile: false,
  logLevel: 'warn',
  build: {
    write: false,
    lib: { entry: 'components/lab/scene.ts', formats: ['iife'], name: 'studio' },
  },
})
const output = Array.isArray(result) ? result[0] : result
if (!('output' in output)) throw new Error('Expected a single build')
const bundle = output.output.find(file => file.type === 'chunk')
if (!bundle) throw new Error('Missing lab bundle')

const directory = 'public/assets/lab'
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=swiftshader'] })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: bundle.code })
  const { posters, share } = await page.evaluate(views => {
    const { studio } = window as typeof window & { studio: typeof import('../components/lab/scene') }
    const canvas = document.createElement('canvas')
    const lab = studio.createLab(canvas)
    const images: Record<string, string> = {}
    const names = ['lab', 'dna', 'terminal', 'lab-mobile']
    for (const dark of [false, true]) {
      lab.theme(dark)
      for (const [index, name] of names.entries()) {
        const mobile = name === 'lab-mobile'
        lab.resize(mobile ? 720 : 1200, mobile ? 576 : 960, 1)
        lab.draw(views[mobile ? 0 : index], 0)
        const url = canvas.toDataURL('image/webp', 0.92)
        if (!url.startsWith('data:image/webp;base64,')) throw new Error('WebP export failed')
        images[name + (dark ? '-dark' : '') + '.webp'] = url.split(',')[1]
      }
    }
    // ImageResponse accepts a PNG data URI for the statically generated social card.
    lab.resize(850, 680, 1)
    lab.theme(false)
    lab.draw(views[0], 0, 0.55)
    const share = canvas.toDataURL('image/png').split(',')[1]
    lab.dispose()
    return { posters: images, share }
  }, shots)
  await writeFile('app/opengraph-image/lab.png', Buffer.from(share, 'base64'))
  for (const [name, data] of Object.entries(posters)) {
    const file = directory + '/' + name
    await writeFile(file, Buffer.from(data, 'base64'))
    console.log(file)
  }
} finally {
  await browser.close()
}
