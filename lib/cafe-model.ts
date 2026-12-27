/** Small, illustrative model for the portfolio. All amounts are whole baht. */
export const CAFE = {
  cash: 120_000,
  otherFixed: 40_000,
  days: 26,
  costPerCup: 30,
  months: 6,
} as const

export const CAFE_INPUTS = {
  cups: { min: 0, max: 140, step: 1, initial: 55 },
  price: { min: 40, max: 150, step: 5, initial: 75 },
  rent: { min: 5_000, max: 80_000, step: 1_000, initial: 25_000 },
} as const

export type CafeInputs = Record<keyof typeof CAFE_INPUTS, number>

export const INITIAL_CAFE: CafeInputs = {
  cups: CAFE_INPUTS.cups.initial,
  price: CAFE_INPUTS.price.initial,
  rent: CAFE_INPUTS.rent.initial,
}

/** Three independent estimates. Keep negative values visible when cash runs out. */
export function forecast({ cups, price, rent }: CafeInputs) {
  const fixed = rent + CAFE.otherFixed
  const contribution = (price - CAFE.costPerCup) * CAFE.days
  const scenarios = [80, 100, 120].map(percent => {
    const daily = Math.round(cups * percent / 100)
    const monthly = daily * contribution - fixed
    const balances = Array.from({ length: CAFE.months + 1 }, (_, month) => CAFE.cash + month * monthly)
    return { percent, daily, monthly, balances, final: balances[CAFE.months] }
  })
  return { breakEven: Math.ceil(fixed / contribution), scenarios }
}

export type Scenario = ReturnType<typeof forecast>['scenarios'][number]
