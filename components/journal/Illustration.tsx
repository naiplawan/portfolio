import Image from 'next/image'
import type { Article } from '@/lib/journal/model'

type Visual = Article['visual']

/** Pure SVG and prerendered posters keep the index independent of WebGL. */
export function Illustration({ visual, className = '', thumbnail = false }: {
  visual: Visual; className?: string; thumbnail?: boolean
}) {
  const sizes = thumbnail ? 'auto, (max-width: 680px) 80px, 212px' : 'auto, (max-width: 680px) 320px, 540px'
  return (
    <div aria-hidden className={'j-illustration ' + className} data-visual={visual}>
      {['lab', 'dna', 'terminal'].includes(visual)
        ? <div className="j-poster" style={{ backgroundImage: 'none' }}>
          {/* Native lazy loading skips the hidden theme. Auto sizes to each card and Studio preview. */}
          <Image src={`/assets/lab/${visual}.webp`} alt="" fill sizes={sizes}
            loading="lazy" className="object-contain dark:hidden" />
          <Image src={`/assets/lab/${visual}-dark.webp`} alt="" fill sizes={sizes}
            loading="lazy" className="hidden object-contain dark:block" />
        </div>
        : <svg viewBox="0 0 100 76" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round">
          <path d="M9 63h82" opacity=".25" />
          <g stroke="var(--leaf)" strokeWidth="2"><path d="M14 16v10m-5-5h10m68 20v8m-4-4h8M78 8v6m-3-3h6" /></g>
          <Drawing name={visual} />
        </svg>}
    </div>
  )
}

function Drawing({ name }: { name: Visual }) {
  const leaf = 'var(--leaf)'
  const paper = 'hsl(var(--background))'
  const tint = 'var(--tint)'
  switch (name) {
    case 'bio':
      return <>
        <path d="M51 23c32 3 31 35-1 35H28" strokeWidth={9} />
        <path d="M51 23c32 3 31 35-1 35H28" stroke={tint} strokeWidth={4} />
        <path d="M19 46h34M46 13l6-8 11 8-6 8m-22 9-5 8 9 6 5-8" fill={leaf} />
        <path d="m29 28 14-18 18 13-14 18z" fill={paper} />
        <path d="M26 55h45l5 8H21z" fill={tint} />
      </>
    case 'globe':
      return <>
        <circle cx={49} cy={36} r={27} fill={tint} />
        <ellipse cx={49} cy={36} rx={12} ry={27} />
        <path d="M24 26h50M24 46h50M49 9v54" />
        <path d="M51 31h33v21H68l-9 7v-7h-8z" fill={paper} />
        <path d="M57 39h21M57 45h15" stroke={leaf} />
      </>
    case 'budget':
      return <>
        <rect x="27" y="9" width="45" height="54" rx="4" fill={tint} />
        <path d="M34 16h31v11H34z" fill={paper} />
        <path d="M56 22h4m-24 13h5m6 0h5m6 0h5M36 44h5m6 0h5m-16 9h5m6 0h5" />
        <path d="M58 42h6v13h-6z" fill={leaf} />
      </>
    case 'stack':
      return <>{[40, 27, 14].map(y => <path key={y} d={`M19 ${y + 10}l30-11 31 11-31 12z`} fill={y === 14 ? tint : paper} />)}
        <path d="m36 24 13-5 14 5-14 6z" fill={leaf} stroke={leaf} /></>
    case 'chart':
      return <>
        <path d="M20 44h12v19H20zm20-13h12v32H40zm20 8h12v24H60z" fill={tint} />
        <path d="m18 33 28-17 20 10 16-15m-12-1h13v13" stroke={leaf} strokeWidth="4" />
      </>
    case 'build':
      return <>
        <path d="M30 25h39v27H31V25" strokeDasharray="4 3" />
        <rect x="21" y="15" width="19" height="19" rx="4" fill={paper} />
        <circle cx={69} cy={25} r={10} fill={tint} />
        <circle cx={31} cy={52} r={10} fill={paper} />
        <rect x="58" y="41" width="22" height="22" rx="4" fill={leaf} stroke={leaf} />
        <path d="m63 52 4 4 8-9" stroke={paper} />
        <path d="m28 20 5 5-5 5" />
      </>
    default:
      return <>
        <rect x="19" y="12" width="62" height="46" rx="3" fill={paper} />
        <path d="M19 24h62m-56-6h3m3 0h3m3 0h3" />
        <path d="M27 32h27v17H27z" fill={tint} />
        <path d="M61 33h12m-12 6h9" />
        <path d="m61 43 18 12-8 1-4 8z" fill={leaf} stroke={leaf} />
      </>
  }
}
