import { afterEach, describe, expect, it, vi } from 'vitest'
import { RateLimiter, formatTimeRemaining } from '../rate-limit'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  window.localStorage.clear()
})

describe('contact send limit', () => {
  it('shares counts between tabs, expires and resets', () => {
    vi.useFakeTimers()
    const first = new RateLimiter('test', { maxAttempts: 1, windowMs: 1000 })
    const second = new RateLimiter('test', { maxAttempts: 1, windowMs: 1000 })
    first.increment()
    expect(second.check()).toEqual({ allowed: false, remaining: 0, resetIn: 1000 })
    vi.advanceTimersByTime(1000)
    expect(first.check()).toEqual({ allowed: true, remaining: 1, resetIn: 1000 })
    first.increment()
    second.reset()
    expect(first.getStatus().attempts).toBe(0)
  })

  it.each(['getItem', 'setItem', 'removeItem'] as const)('counts in memory when %s is blocked', (method) => {
    const limiter = new RateLimiter('test', { maxAttempts: 1 })
    vi.spyOn(Storage.prototype, method).mockImplementation(() => { throw new Error('Storage blocked') })
    limiter.reset()
    expect(limiter.check().allowed).toBe(true)
    limiter.increment()
    expect(limiter.check().allowed).toBe(false)
    limiter.reset()
    expect(limiter.check().allowed).toBe(true)
  })

  it('handles malformed, old and unknown stored formats', () => {
    const limiter = new RateLimiter('test')
    for (const stored of ['{', 'null', '{"attempts":"x"}', '{"version":2,"attempts":4}']) {
      window.localStorage.setItem('rate_limit_test', stored)
      expect(limiter.check().remaining).toBe(3)
    }
    window.localStorage.setItem('rate_limit_test', JSON.stringify({ attempts: 1, resetTime: Date.now() + 10000 }))
    expect(limiter.check().remaining).toBe(2)
  })

  it('rounds wait times up', () => {
    expect(formatTimeRemaining(400)).toBe('1 second')
    expect(formatTimeRemaining(61000)).toBe('2 minutes')
    expect(formatTimeRemaining(3600000)).toBe('1 hour')
  })
})
