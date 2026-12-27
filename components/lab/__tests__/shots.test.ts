import { describe, expect, it } from 'vitest'
import { degrees, elevation, interpolate, shots } from '../shots'

describe('lab camera', () => {
  it('reaches the exact selected pose and clamps times outside the animation', () => {
    expect(interpolate(shots[0], shots[1], -0.01)).toBe(shots[0])
    expect(interpolate(shots[0], shots[1], 1.1)).toBe(shots[1])
  })

  it('takes the short path across zero, including after a long drag', () => {
    const from = { ...shots[0], yaw: 8 * Math.PI - 0.1 }
    const to = { ...shots[1], yaw: 0.1 }
    const midway = interpolate(from, to, 0.5)
    expect(midway.yaw).toBeCloseTo(8 * Math.PI)
    expect(midway.dna).toBe(0.5)
  })

  it('clamps vertical drags and wraps the accessible angle within the slider range', () => {
    expect(elevation(-5)).toBeGreaterThan(0)
    expect(elevation(5)).toBeLessThan(Math.PI / 2)
    expect(elevation(0.4)).toBeCloseTo(0.4)
    expect(degrees(-Math.PI / 2)).toBe(270)
    expect(degrees(4 * Math.PI + Math.PI / 4)).toBe(45)
    expect(degrees(-0.00001)).toBe(0)
  })

  it('keeps both instruments on a valid platform when a transition is interrupted', () => {
    const midway = interpolate(shots[0], shots[2], 0.67)
    for (const time of [0, 0.2, 0.5, 0.9, 1]) {
      const shot = interpolate(midway, shots[1], time)
      expect(shot.code).toBeGreaterThanOrEqual(0)
      expect(shot.dna).toBeGreaterThanOrEqual(0)
      expect(shot.dna + shot.code).toBeLessThanOrEqual(1)
      expect(shot.span).toBeGreaterThan(0)
    }
  })
})
