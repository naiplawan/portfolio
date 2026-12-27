import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.beforeEach(async ({ context, baseURL }) => {
  await context.route('**/*', route =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort())
})

test('the initial lab is fully illustrated without scripts', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 720 } })
  try {
    await page.route('**/*', route =>
      new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort())
    const image = page.waitForResponse(response => response.url().endsWith('/assets/lab/lab-mobile.webp'))
    await page.goto(baseURL + '/th')
    expect((await image).ok()).toBe(true)
    await expect(page.locator('.lab-print').first()).toHaveCSS('background-image', /lab-mobile\.webp/)
    await expect(page.locator('.lab-explorer :is(canvas,button)')).toHaveCount(0)
    await expect(page.locator('.intro-links a')).toHaveCount(3)
  } finally {
    await page.close()
  }
})

test('the posters support selection, dark mode and the large view without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof original>) {
      return args[0] === 'webgl2' ? null : original.apply(this, args)
    } as typeof original
  })
  await page.goto('/')
  const hero = page.locator('.lab-explorer')
  await hero.getByRole('button', { name: 'DNA' }).click()
  await expect(hero.locator('canvas')).toHaveCount(0)
  await expect(hero.locator('.lab-print').first()).toHaveCSS('background-image', /dna\.webp/)
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await expect(hero.locator('.lab-print').first()).toHaveCSS('background-image', /dna-dark\.webp/)
  await hero.getByRole('button', { name: 'Expand lab' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Terminal' }).click()
  await expect(dialog.locator('.lab-print')).toHaveCSS('background-image', /terminal-dark\.webp/)
  await page.keyboard.press('Escape')
  await expect(hero.getByRole('button', { name: 'Expand lab' })).toBeFocused()
})

test('a data-saving connection loads WebGL only on request and can recover to a poster', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }))
  await page.goto('/')
  const hero = page.locator('.lab-explorer')
  await hero.getByRole('button', { name: 'Terminal' }).click()
  await expect(hero.locator('canvas')).toHaveCount(0)
  await hero.getByRole('button', { name: 'Load 3D model' }).click()
  const lab = hero.locator('canvas[data-ready]')
  await expect(lab).toBeVisible({ timeout: 15000 })
  await expect(hero.locator('.lab-stage').first()).toHaveAttribute('data-scene', 'terminal')
  await lab.dispatchEvent('webglcontextlost')
  await expect(hero.locator('canvas')).toHaveCount(0)
  await expect(hero.locator('.lab-print').first()).toHaveCSS('background-image', /terminal\.webp/)
})

test('the keyboard rotates the same canvas inside and outside the dialog', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/th')
  const canvas = page.locator('.lab-slot canvas[data-ready]')
  await expect(canvas).toBeVisible({ timeout: 15000 })
  await expect(canvas).toHaveCSS('touch-action', /pan-y/)
  await expect(page.locator('.lab-motion').first()).toBeHidden()
  await canvas.press('ArrowLeft')
  await expect(canvas).toHaveAttribute('aria-valuenow', '345')
  const expand = page.getByRole('button', { name: 'ขยายห้องแล็บ' })
  await expand.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('canvas')).toHaveAttribute('aria-valuenow', '345')
  await expect(canvas).toBeFocused()
  await dialog.getByRole('button', { name: 'หมุนขวา' }).click()
  await expect(canvas).toHaveAttribute('aria-valuenow', '15')
  const { violations } = await new AxeBuilder({ page }).include('.lab-dialog').analyze()
  expect(violations.map(issue => issue.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(expand).toBeFocused()
  await expect(page.locator('.lab-explorer > .lab-stage canvas')).toHaveAttribute('aria-valuenow', '15')
  await canvas.press('Home')
  await expect(canvas).toHaveAttribute('aria-valuenow', '0')
})

test('object picking changes views, dragging rotates without picking', async ({ page }) => {
  await page.goto('/')
  const stage = page.locator('.lab-explorer > .lab-stage')
  const canvas = stage.locator('canvas[data-ready]')
  await expect(canvas).toBeVisible({ timeout: 15000 })
  const bounds = (await canvas.boundingBox())!
  const x = (v: number) => bounds.x + bounds.width * v
  const y = (v: number) => bounds.y + bounds.height * v
  await page.mouse.click(x(0.235), y(0.315))
  await expect(stage).toHaveAttribute('data-scene', 'dna')
  await page.mouse.click(x(0.5), y(0.5))
  await expect(stage).toHaveAttribute('data-scene', 'lab')
  await page.mouse.click(x(0.75), y(0.445))
  await expect(stage).toHaveAttribute('data-scene', 'terminal')
  await page.mouse.move(x(0.34), y(0.51))
  await page.mouse.down()
  await page.mouse.move(x(0.75), y(0.55), { steps: 4 })
  await page.mouse.up()
  await expect(canvas).not.toHaveAttribute('aria-valuenow', '0')
  await expect(stage).toHaveAttribute('data-scene', 'terminal')
})

test('pausing and changing the motion preference preserve all the controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const lab = page.locator('.lab-explorer > .lab-stage')
  await lab.getByRole('button', { name: 'Pause animation' }).click()
  await expect(lab).toHaveAttribute('data-paused', 'true')
  await lab.getByRole('button', { name: 'DNA' }).click()
  await expect(lab).toHaveAttribute('data-scene', 'dna')
  await lab.getByRole('button', { name: 'Resume animation' }).click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(lab.locator('.lab-motion')).toBeHidden()
  await lab.getByRole('button', { name: 'Lab', exact: true }).click()
  await expect(lab.locator('canvas')).toBeVisible()
  await expect(lab).toHaveAttribute('data-scene', 'lab')
})

test.describe('short touch screens', () => {
  test.use({ hasTouch: true, viewport: { width: 640, height: 320 } })

  test('tapping an instrument selects it and all enlarged controls fit in landscape', async ({ page }) => {
    await page.goto('/th')
    const canvas = page.locator('canvas[data-ready]')
    await expect(canvas).toBeVisible({ timeout: 15000 })
    const box = (await canvas.boundingBox())!
    await page.touchscreen.tap(box.x + box.width * 0.75, box.y + box.height * 0.445)
    await expect(page.locator('.lab-explorer > .lab-stage')).toHaveAttribute('data-scene', 'terminal')
    await page.getByRole('button', { name: 'ขยายห้องแล็บ' }).tap()
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('canvas')).toBeInViewport({ ratio: 0.99 })
    expect(await dialog.evaluate(el => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)).toBe(true)
    const close = dialog.getByRole('button', { name: 'ปิดห้องแล็บ' })
    await expect(close).toBeInViewport({ ratio: 0.99 })
    await expect(dialog.getByRole('button', { name: 'หมุนขวา' })).toBeInViewport({ ratio: 0.99 })
    await close.tap()
    await expect(dialog).toBeHidden()
  })
})

test('the project window stays still when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/projects/perd-wai')
  const preview = page.locator('.preview-window').first()
  const device = preview.locator('.preview-device')
  const { violations } = await new AxeBuilder({ page }).include('.preview').analyze()
  expect(violations.map(issue => issue.id)).toEqual([])
  await expect(preview).toHaveAccessibleName(/Perd Wai \/ Forecast/)
  await preview.hover({ position: { x: 30, y: 30 } })
  if (await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)) {
    await expect(device).not.toHaveCSS('transform', 'none')
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(device).toHaveCSS('transform', 'none')
  await preview.click()
  await expect(page.getByRole('dialog')).toBeVisible()
})
