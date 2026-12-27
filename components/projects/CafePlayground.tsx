'use client'

import { useId, useState } from 'react'
import { ArrowUpRight, RotateCcw } from 'lucide-react'
import { CAFE, CAFE_INPUTS, INITIAL_CAFE, forecast, type CafeInputs, type Scenario } from '@/lib/cafe-model'
import type { Locale } from '@/lib/i18n'
import { useHydrated } from '@/components/ui/use-hydrated'

const money = (amount: number) => (amount < 0 ? '−' : '') + '฿' + Math.abs(amount).toLocaleString('en-US')
const keys = Object.keys(CAFE_INPUTS) as (keyof CafeInputs)[]
const months = Array.from({ length: CAFE.months + 1 }, (_, m) => m)
const lines = [
  { ink: 'hsl(var(--muted-foreground))', dash: '3 5' },
  { ink: 'hsl(var(--accent))', dash: undefined },
  { ink: 'hsl(var(--foreground))', dash: '11 6' },
]

function CashChart({ scenarios, th }: { scenarios: Scenario[]; th: boolean }) {
  const low = Math.min(0, scenarios[0].final)
  const high = Math.max(CAFE.cash, scenarios[2].final)
  // Keep the zero line in view even if all six balances are positive.
  const tick = 10 ** Math.floor(Math.log10((high - low) / 3))
  const interval = Math.ceil((high - low) / (4 * tick)) * tick
  const min = Math.floor(low / interval) * interval
  const max = Math.ceil(high / interval) * interval
  const ticks = Array.from({ length: (max - min) / interval + 1 }, (_, i) => min + i * interval)
  const x = (month: number) => 76 + 75 * month
  const y = (amount: number) => 24 + 198 * (max - amount) / (max - min)
  return (
    <svg className="cash-chart block w-full" viewBox="0 0 552 266" aria-hidden>
      {ticks.map(t => (
        <g key={t}>
          <text x="65" y={y(t) + 5} textAnchor="end">{t / 1000}</text>
          <line x1={x(0)} y1={y(t)} x2={x(CAFE.months)} y2={y(t)}
            stroke={t === 0 ? 'hsl(var(--muted-foreground))' : 'hsl(var(--rule))'} />
        </g>
      ))}
      {months.map(month => (
        <text key={month} x={x(month)} y="254" textAnchor="middle">{month || (th ? 'เริ่ม' : 'Start')}</text>
      ))}
      {[0, 2, 1].map(i => (
        <g key={i} stroke={lines[i].ink}>
          <polyline fill="none" points={scenarios[i].balances.map((value, month) => `${x(month)},${y(value)}`).join(' ')}
            strokeWidth={i === 1 ? 4 : 2.5} strokeDasharray={lines[i].dash} />
          {scenarios[i].balances.map((value, month) => (
            <circle key={month} cx={x(month)} cy={y(value)} r={i === 1 ? 4.5 : 3}
              strokeWidth="2.5" fill={i === 1 ? lines[i].ink : 'hsl(var(--background))'} />
          ))}
        </g>
      ))}
    </svg>
  )
}

export function CafePlayground({ locale, liveUrl }: { locale: Locale; liveUrl?: string }) {
  const th = locale === 'th'
  const ready = useHydrated()
  const [values, setValues] = useState(INITIAL_CAFE)
  const { scenarios, breakEven } = forecast(values)
  const base = scenarios[1]
  const id = useId()
  const labels = th
    ? { cups: 'ยอดขายต่อวัน', price: 'ราคาต่อแก้ว', rent: 'ค่าเช่าต่อเดือน' }
    : { cups: 'Cups sold per day', price: 'Price per cup', rent: 'Monthly rent' }
  const cases = th ? ['ขายน้อยลง', 'ตามแผน', 'ขายมากขึ้น'] : ['Fewer sales', 'Your plan', 'More sales']
  const daily = (cups: number) => th ? `${cups} แก้ว` : `${cups} ${cups === 1 ? 'cup' : 'cups'}`

  return (
    <section id="playground" data-walk="cup" aria-labelledby={id} className="playground">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <p className="font-mono text-xs text-accent">Perd Wai / {th ? 'ลองปรับตัวเลข' : 'Playground'}</p>
        <button type="button" onClick={() => setValues(INITIAL_CAFE)} disabled={!ready}
          className="ed-link inline-flex min-h-11 items-center gap-1.5 text-sm">
          <RotateCcw size={15} aria-hidden /> {th ? 'คืนค่าเดิม' : 'Reset inputs'}
        </button>
      </div>
      <h2 className="mt-1 max-w-3xl text-balance text-[clamp(1.875rem,4vw,3.25rem)] leading-[1.08]" id={id}>
        {th ? 'อีกหกเดือน ร้านจะเหลือเงินเท่าไร?' : 'Six months of café sales'}
      </h2>
      <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
        {th ? 'ลองปรับตัวเลข แล้วเทียบกับกรณีที่ขายได้มากขึ้นหรือน้อยลงประมาณ 20%' :
          'Move the sliders to compare your plan with selling about 20% fewer or more cups each day.'}
      </p>
      <div className="mt-5 grid gap-3 md:mt-9 md:grid-cols-[2fr_3fr] md:gap-9 lg:gap-16">
        <div>
          <fieldset disabled={!ready}>
            <legend className="sr-only">{th ? 'สมมติฐานรายเดือน' : 'Monthly assumptions'}</legend>
            {keys.map(key => {
              const { min, max, step } = CAFE_INPUTS[key]
              const formatted = key === 'cups' ? daily(values[key]) : money(values[key])
              return (
                <div key={key} className="md:mb-4">
                  <div className="flex flex-wrap items-center justify-between gap-x-3">
                    <label className="text-sm font-medium" htmlFor={id + key}>{labels[key]}</label>
                    <span className="font-mono text-sm tabular-nums text-accent">{formatted}</span>
                  </div>
                  <input type="range" id={id + key} min={min} max={max} step={step} value={values[key]}
                    className="block h-11 w-full cursor-pointer accent-accent" aria-valuetext={formatted}
                    onChange={event => setValues({ ...values, [key]: event.currentTarget.valueAsNumber })} />
                </div>
              )
            })}
          </fieldset>
          <noscript><p>{th ? 'เปิด JavaScript เพื่อปรับค่า หรือดูตารางตัวอย่างด้านล่าง' : 'Enable JavaScript to change the inputs, or read the example table below.'}</p></noscript>
        </div>

        <figure className="min-w-0" aria-label={th ? 'ผลคาดการณ์' : 'Forecast'}>
          <div className="flex flex-wrap justify-between gap-2 border-b pb-2">
            <div>
              <p className="text-sm text-muted-foreground">{th ? 'เงินคงเหลือเดือนที่ 6' : 'Cash after six months'}</p>
              <p data-balance className={`font-display text-2xl font-semibold tabular-nums lg:text-3xl ${base.final < 0 ? 'text-destructive' : 'text-accent'}`}>{money(base.final)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{th ? 'จุดคุ้มทุนต่อวัน' : 'Daily break-even'}</p>
              <p data-break-even className="font-display text-2xl font-semibold tabular-nums lg:text-3xl">{daily(breakEven)}</p>
            </div>
          </div>
          <p role="status" aria-atomic className="my-2 text-sm">
            {th ? `เงินสดเปลี่ยนเดือนละ ${money(base.monthly)}` : `Monthly change ${money(base.monthly)}`}
            <span className="sr-only">
              {th ? ` เดือนที่ 6 เหลือ ${money(base.final)} จุดคุ้มทุน ${daily(breakEven)}ต่อวัน`
                : `. Month six ${money(base.final)}. Break-even at ${daily(breakEven)} per day.`}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">{th ? 'เงินคงเหลือรายเดือน (พันบาท)' : 'Monthly balance · thousands of baht'}</p>
          <CashChart scenarios={scenarios} th={th} />
          <figcaption className="mt-3 grid grid-cols-3 gap-1 text-xs">
            {scenarios.map((s, i) => (
              <span key={s.percent} className="flex flex-col items-center gap-1 text-center">
                <svg width="24" height="6" aria-hidden><path d="M0 3H24" stroke={lines[i].ink} strokeDasharray={lines[i].dash} strokeWidth="3" /></svg>
                <span>{cases[i]}</span>
                <span className="font-mono">{daily(s.daily)}</span>
              </span>
            ))}
          </figcaption>
          <details className="decision mt-5 border-y">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-medium">{th ? 'ตารางเงินคงเหลือ' : 'View monthly balances'}</summary>
            <div className="overflow-x-auto">
              <table className="cash-table mb-4 w-full text-right text-xs tabular-nums sm:text-sm">
                <caption className="sr-only">{th ? 'เงินคงเหลือรายเดือน (บาท)' : 'Monthly balance (THB)'}</caption>
                <thead><tr><th scope="col" className="text-left">{th ? 'เดือน' : 'Month'}</th>{cases.map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
                <tbody>{months.map(m => (
                  <tr key={m} className="border-t">
                    <th scope="row" className="py-2 text-left font-medium">{m || (th ? 'เริ่ม' : 'Start')}</th>
                    {scenarios.map(s => <td key={s.percent}>{money(s.balances[m])}</td>)}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </details>
        </figure>
      </div>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-x-12 gap-y-2">
        <p className="max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
          {th ? `ตัวอย่างย่อจาก Perd Wai ใช้ข้อมูลสมมติและปัดยอดขายเป็นจำนวนแก้วเต็ม เริ่มด้วยเงินสด ${money(CAFE.cash)} เปิดเดือนละ ${CAFE.days} วัน ต้นทุนแก้วละ ${money(CAFE.costPerCup)} และค่าใช้จ่ายคงที่อื่น ${money(CAFE.otherFixed)} ต่อเดือน ตัวเลขติดลบหมายถึงเงินขาด`
            : `A simplified Perd Wai example with fictional inputs. Sales round to whole cups. Start with ${money(CAFE.cash)}, trade ${CAFE.days} days a month and spend ${money(CAFE.costPerCup)} per cup plus ${money(CAFE.otherFixed)} in monthly costs before rent. Negative balances show a shortfall.`}
        </p>
        {liveUrl && <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="ed-link inline-flex min-h-11 items-center gap-1 text-sm">
          {th ? 'เปิด Perd Wai ตัวเต็ม' : 'Open the full Perd Wai app'} <ArrowUpRight size={16} aria-hidden />
        </a>}
      </div>
    </section>
  )
}
