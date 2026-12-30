'use client'

import { useState } from 'react'

export function CaseWalk({ entries, th }: { entries: string[][]; th: boolean }) {
  const [step, select] = useState(-1)
  return (
    <>
      <div
        className="mb-4 flex flex-wrap gap-2"
        role="group"
        aria-label={th ? 'อ่านกรณีศึกษา' : 'Explore the case study'}
      >
        {[th ? 'ทั้งหมด' : 'All', ...entries.map((_, i) => '0' + (i + 1))].map((label, i) => (
          <button
            key={label}
            aria-pressed={step === i - 1}
            onClick={() => select(i - 1)}
            aria-label={i ? label + ' · ' + entries[i - 1][0] : label}
            className="min-h-11 min-w-11 rounded border px-3 font-mono text-sm hover:border-accent aria-pressed:bg-foreground aria-pressed:text-background"
          >
            {label}
          </button>
        ))}
      </div>
      <dl className="divide-y border-y" aria-live="polite">
        {entries.map(([label, body], index) => (
          <div key={label} hidden={step >= 0 && step !== index} className="py-5">
            <dt className="mb-2 font-mono text-sm text-accent">{label}</dt>
            <dd className="text-pretty leading-relaxed">{body}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}
