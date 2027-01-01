import { PixelGroup } from '@/components/pixel/PixelSprite'
import { BACTERIUM, FLAGELLUM_FRAMES, MAGNIFIER } from '@/components/pixel/sprites'
import styles from './specimen.module.css'

/** 404 art: a bacterium squirms on a slide while a magnifier sweeps for the missing page. */
export function SpecimenScene({ className, th }: { className?: string; th: boolean }) {
  return (
    <svg
      viewBox="0 0 48 22"
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label={th ? 'แว่นขยายค้นหาหน้าที่หายไปบนสไลด์ที่มีแบคทีเรีย' : 'A bacterium on a microscope slide with a magnifying glass searching for the missing page.'}
    >
      {/* Slide */}
      <rect x={2} y={19} width={44} height={1} className="px-m" />
      <g className={styles.bacterium}>
        <PixelGroup sprite={BACTERIUM} x={10} y={12} />
        {FLAGELLUM_FRAMES.map((frame, i) => (
          <PixelGroup
            key={i}
            sprite={frame}
            x={24}
            y={11}
            className={styles.flagellum}
            visibility={i === 0 ? undefined : 'hidden'}
          />
        ))}
      </g>
      <PixelGroup sprite={MAGNIFIER} x={30} y={1} className={styles.magnifier} />
    </svg>
  )
}
