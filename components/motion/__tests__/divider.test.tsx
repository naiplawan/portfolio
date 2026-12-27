import { render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DnaDivider } from '../DnaDivider'

/** Only the scroll driver is fake. Run the actual SVG renderer over one full sweep. */
const driver = vi.hoisted(() => ({ seek: (_progress: number) => {} }))

vi.mock('../gsap', async () => {
  const { useLayoutEffect } = await import('react')
  return {
    MOTION_OK: 'no-preference',
    useGSAP: (setup: () => void) => useLayoutEffect(() => setup(), [setup]),
    gsap: {
      matchMedia: () => ({ add: (_query: string, setup: () => void) => setup(), revert: () => {} }),
      utils: { toArray: (selector: string, root: SVGElement) => Array.from(root.querySelectorAll(selector)) },
      to: (state: { progress: number }, { onUpdate }: { onUpdate: () => void }) => {
        driver.seek = progress => { state.progress = progress; onUpdate() }
      },
    },
  }
})

it('counts divider writes for 52 evenly spaced steps and checks every pixel against a full redraw', () => {
  const { container } = render(<DnaDivider />)
  const top = [...container.querySelectorAll('.strand-a')]
  const bottom = [...container.querySelectorAll('.strand-b')]
  const rungs = [...container.querySelectorAll('.rung')]
  const all = [...top, ...bottom, ...rungs]
  const calls = all.map(rect => vi.spyOn(rect, 'setAttribute'))
  const baseline = (2 * top.length + 2 * bottom.length + rungs.length) * 52
  const check = (progress: number) => {
    driver.seek(progress)
    const step = Math.round(progress * 8) / 8
    for (let x = 0; x < top.length; x++) {
      const offset = Math.round(3 * Math.sin(x / 16 * Math.PI * 2) * (1 - step))
      const filled = x < Math.round(step * top.length)
      if (Number(top[x].getAttribute('y')) !== 4 - offset || Number(bottom[x].getAttribute('y')) !== 4 + offset ||
        top[x].classList.contains('px-g') !== filled || bottom[x].classList.contains('px-g') !== filled) {
        throw new Error(`Mismatch at column ${x} and progress ${progress}`)
      }
    }
    expect(rungs.every(rect => Number(rect.getAttribute('opacity') ?? 1) === 1 - step)).toBe(true)
  }
  try {
    for (let i = 1; i <= 52; i++) check(i / 52)
    expect(baseline).toBe(34320)
    expect(calls.reduce((count, spy) => count + spy.mock.calls.length, 0)).toBe(1080)
    // Reversing or jumping across steps should recover exactly the same shapes.
    for (const progress of [0.85, 0.2, 0.7, 0]) check(progress)
  } finally {
    calls.forEach(spy => spy.mockRestore())
  }
})
