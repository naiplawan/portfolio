import { describe, expect, it } from 'vitest'
import { CAFE, CAFE_INPUTS, INITIAL_CAFE, forecast } from '../cafe-model'

describe('café playground', () => {
  it('compares three sales volumes with the same initial cash', () => {
    const result = forecast(INITIAL_CAFE)
    expect(result.breakEven).toBe(56)
    expect(result.scenarios.map(s => s.daily)).toEqual([44, 55, 66])
    expect(result.scenarios.map(s => s.final)).toEqual([38880, 116100, 193320])
    expect(result.scenarios[1].balances).toEqual([120000,119350,118700,118050,117400,116750,116100])
  })

  it('shows a cash shortfall, including when no cups sell', () => {
    const { scenarios } = forecast({ ...INITIAL_CAFE, cups: 0 })
    expect(scenarios.every(s => s.final === -270000)).toBe(true)
  })

  it('rounds units and finds the smallest whole-cup volume covering monthly costs', () => {
    for (const price of [CAFE_INPUTS.price.min, INITIAL_CAFE.price, CAFE_INPUTS.price.max]) {
      for (const rent of [CAFE_INPUTS.rent.min, INITIAL_CAFE.rent, CAFE_INPUTS.rent.max]) {
        const { breakEven, scenarios } = forecast({ cups: 53, price, rent })
        expect(scenarios.map(s => s.daily)).toEqual([42, 53, 64])
        const at = (cups: number) => forecast({ cups, price, rent }).scenarios[1].final
        expect(at(breakEven)).toBeGreaterThanOrEqual(CAFE.cash)
        expect(at(breakEven - 1)).toBeLessThan(CAFE.cash)
      }
    }
  })
})
