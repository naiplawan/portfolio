'use client'

import { Fragment, useRef } from 'react'
import { MOTION_OK, gsap, useGSAP } from './gsap'

const COLUMNS = 160
const AMPLITUDE = 3
const MID = 4
const WAVELENGTH = 16

/** Strand offset for a column at a given unwind progress (0 = helix, 1 = flat bar). */
const offset = (column: number, progress: number) =>
  Math.round(AMPLITUDE * Math.sin((column / WAVELENGTH) * Math.PI * 2) * (1 - progress))

/**
 * Section divider: a pixel double helix that untwists into a loading bar as it
 * scrolls through the viewport. Purely decorative; at rest it is the helix.
 */
export function DnaDivider() {
  const root = useRef<SVGSVGElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(MOTION_OK, () => {
        const top = gsap.utils.toArray<SVGRectElement>('.strand-a', root.current)
        const bottom = gsap.utils.toArray<SVGRectElement>('.strand-b', root.current)
        const rungs = gsap.utils.toArray<SVGRectElement>('.rung', root.current)
        const state = { progress: 0 }

        let previous = 0
        const render = (progress: number) => {
          const step = Math.round(progress * 8) / 8
          if (step === previous) return

          // Only touch the pixels that moved or changed colour between frames.
          const filled = Math.round(step * COLUMNS)
          const oldFilled = Math.round(previous * COLUMNS)
          top.forEach((rect, column) => {
            const dy = offset(column, step)
            if (dy !== offset(column, previous)) {
              rect.setAttribute('y', String(MID - dy))
              bottom[column].setAttribute('y', String(MID + dy))
            }
            if ((column < filled) !== (column < oldFilled)) {
              rect.setAttribute('class', column < filled ? 'strand-a px-g' : 'strand-a px-l')
              bottom[column].setAttribute('class', column < filled ? 'strand-b px-g' : 'strand-b px-m')
            }
          })
          rungs.forEach((rect) => rect.setAttribute('opacity', String(1 - step)))
          previous = step
        }

        gsap.to(state, {
          progress: 1,
          ease: 'none',
          onUpdate: () => render(state.progress),
          scrollTrigger: {
            trigger: root.current,
            start: 'top 85%',
            end: 'top 35%',
            scrub: true,
          },
        })
        return () => render(0)
      })

      return () => mm.revert()
    },
    { scope: root }
  )

  return (
    <div className="container-premium" aria-hidden="true">
      <svg
        ref={root}
        viewBox={`0 0 ${COLUMNS} ${MID * 2 + 1}`}
        shapeRendering="crispEdges"
        className="block h-auto w-full"
      >
        {Array.from({ length: COLUMNS }, (_, column) => {
          const dy = offset(column, 0)
          return (
            <Fragment key={column}>
              {column % 4 === 0 && Math.abs(dy) > 1 && (
                <rect
                  className="rung px-m"
                  x={column}
                  y={MID - Math.abs(dy) + 1}
                  width={1}
                  height={Math.abs(dy) * 2 - 1}
                />
              )}
              <rect className="strand-a px-l" x={column} y={MID - dy} width={1} height={1} />
              <rect className="strand-b px-m" x={column} y={MID + dy} width={1} height={1} />
            </Fragment>
          )
        })}
      </svg>
    </div>
  )
}
