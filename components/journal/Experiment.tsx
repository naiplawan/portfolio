'use client'

import { useRef, useState } from 'react'
import { LabExplorer } from '@/components/lab/LabExplorer'
import { trackArticle } from '@/components/analytics/events'
import { useHydrated } from '@/components/ui/use-hydrated'
import { forecast, INITIAL_CAFE } from '@/lib/cafe-model'
import { localPath, type Locale } from '@/lib/i18n'
import type { Article } from '@/lib/journal/model'

function Range({ label, min, max, step = 1, value, change }: {
  label: string; min: number; max: number; step?: number; value: number; change: (n: number) => void
}) {
  const ready = useHydrated()
  return <label className="j-range">{label}<b>{value.toLocaleString('en-US')}</b>
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value}
      disabled={!ready} onChange={event => change(event.target.valueAsNumber)} />
  </label>
}

function Estimate({ th, cafe }: { th: boolean; cafe: boolean }) {
  const [units, setUnits] = useState(cafe ? INITIAL_CAFE.cups : 5)
  const [cost, setCost] = useState(cafe ? INITIAL_CAFE.rent : 4000)
  const { breakEven, scenarios } = forecast({ ...INITIAL_CAFE, cups: units, rent: cost })
  const result = cafe ? scenarios[1].monthly : units * cost
  return <>
    <Range label={cafe ? (th ? 'แก้วต่อวัน' : 'Cups per day') : (th ? 'จำนวนวัน' : 'Work days')}
      min={cafe ? 0 : 1} max={cafe ? 140 : 30} value={units} change={setUnits} />
    <Range label={cafe ? (th ? 'ค่าเช่าต่อเดือน (บาท)' : 'Monthly rent (฿)') : (th ? 'บาทต่อวัน' : 'Daily rate (฿)')}
      min={cafe ? 5000 : 500} max={cafe ? 80000 : 15000} step={cafe ? 1000 : 500} value={cost} change={setCost} />
    <output className="j-output">
      {cafe ? (th ? 'ส่วนต่างต่อเดือน' : 'Monthly balance') : (th ? 'ค่าแรงตามสมมติฐาน' : 'Illustrative labour cost')}
      <strong>{result.toLocaleString('en-US')} ฿</strong>
      {cafe && (th ? 'จุดคุ้มทุน ' + breakEven + ' แก้วต่อวัน' : 'Break-even at ' + breakEven + ' cups per day')}
    </output>
    <p>{cafe ? (th ? 'สมมติขาย 75 บาท ต้นทุน 30 บาท เปิด 26 วัน ค่าใช้จ่ายคงที่อื่น 40,000 บาทต่อเดือน' :
      'Assumes ฿75 per cup, ฿30 cost, 26 days and ฿40,000 of other fixed costs per month.') :
      (th ? 'ใช้ทดลองเท่านั้น ราคาจริงขึ้นกับบรีฟ และยังไม่รวมค่าดูแลต่อเนื่อง' : 'Sample inputs only. Ongoing costs are excluded.')}</p>
  </>
}

function PixelFrames({ th }: { th: boolean }) {
  const [percent, setPercent] = useState(25)
  const frame = Math.round(percent / 100 * 8)
  return <>
    <svg className="j-dna" aria-hidden viewBox="0 0 80 10" shapeRendering="crispEdges">
      {Array.from({ length: 80 }, (_, x) => {
        const y = Math.round(Math.sin(x * Math.PI / 8) * 3 * (1 - frame / 8))
        return <g key={x} fill={x < frame * 10 ? 'var(--leaf)' : 'currentColor'}>
          <rect x={x} y={4 - y} width="1" height="1" />
          <rect x={x} y={4 + y} width="1" height="1" />
        </g>
      })}
    </svg>
    <Range label={th ? 'ระยะเลื่อน (%)' : 'Scroll position (%)'} min={0} max={100} value={percent} change={setPercent} />
    <output className="j-output">{th ? 'ขั้นที่วาด' : 'Rendered step'}<strong>{frame} / 8</strong></output>
    <p>{th ? 'ลองขยับจาก 25 ไป 30 ภาพจำลองยังอยู่ขั้นเดียวกัน จึงใช้ภาพเดิมได้' :
      'Move from 25 to 30. The illustration stays on the same step, so the renderer can reuse it.'}</p>
  </>
}

function UrlPairs({ th }: { th: boolean }) {
  const [path, setPath] = useState('/projects/perd-wai')
  const ready = useHydrated()
  return <>
    <label>{th ? 'เลือกหน้า' : 'Choose a path'}
      <select value={path} disabled={!ready} onChange={e => setPath(e.target.value)}>
        {['/', '/projects/perd-wai', '/journal', '/contact'].map(p => <option key={p}>{p}</option>)}
      </select>
    </label>
    <output className="j-pairs">
      {(['en', 'th'] as const).map(lang =>
        <span key={lang}>{lang.toUpperCase()} <a className="ed-link" href={localPath(lang, path)}>{localPath(lang, path)}</a></span>)}
    </output>
  </>
}

export function Experiment({ demo, locale, slug }: { demo: Article['demo']; locale: Locale; slug: string }) {
  const tried = useRef(false)
  const th = locale === 'th'
  if (demo === 'none') return null
  const record = () => {
    if (!tried.current) trackArticle('demo', slug, locale)
    tried.current = true
  }
  return <div className="j-experiment" onPointerDown={record} onKeyDown={record}>
    {demo === 'lab' ? <LabExplorer locale={locale} /> :
      demo === 'pixel' ? <PixelFrames th={th} /> :
      demo === 'locale' ? <UrlPairs th={th} /> :
      <Estimate key={demo} th={th} cafe={demo === 'cafe'} />}
  </div>
}
