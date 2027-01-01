import { render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { DecodeText } from '../DecodeText'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function setup(matches = true) {
  vi.useFakeTimers()
  const motion = Object.assign(new EventTarget(), { matches })
  vi.stubGlobal('matchMedia', () => motion)
  let enter = () => {}
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      enter = () => callback([{ isIntersecting: true }])
    }
    observe() {}
    disconnect() {}
  })
  const view = render(<DecodeText text="services" />)
  return { ...view, motion, enter: () => enter() }
}

it('only scrambles the visible copy on entry and settles within 800 ms', () => {
  const { container, enter } = setup()
  const visible = container.querySelector('[aria-hidden]')
  expect(visible).toHaveTextContent('services')
  enter()
  expect(visible).not.toHaveTextContent('services')
  expect(container.querySelector('.sr-only')).toHaveTextContent('services')
  vi.advanceTimersByTime(800)
  expect(visible).toHaveTextContent('services')
  expect(vi.getTimerCount()).toBe(0)
})

it('cancels pending frames on label changes, reduced motion and unmount', () => {
  const { container, enter, motion, rerender, unmount } = setup()
  enter()
  rerender(<DecodeText text="work" />)
  const visible = container.querySelector('[aria-hidden]')
  expect(visible).toHaveTextContent('work')
  expect(vi.getTimerCount()).toBe(0)
  enter()
  motion.matches = false
  motion.dispatchEvent(new Event('change'))
  expect(visible).toHaveTextContent('work')
  expect(vi.getTimerCount()).toBe(0)
  rerender(<DecodeText text="contact" />)
  enter()
  expect(container.querySelector('[aria-hidden]')).toHaveTextContent('contact')
  motion.matches = true
  rerender(<DecodeText text="about" />)
  enter()
  unmount()
  expect(vi.getTimerCount()).toBe(0)
})
