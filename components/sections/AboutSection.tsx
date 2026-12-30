import type { Site } from '@/lib/studio/control'
import { localPath, type LocalizedProps } from '@/lib/i18n'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { MitosisHero } from '@/components/motion/MitosisHero'
import { LevelMap } from '@/components/motion/LevelMap'
import { RevealRows } from '@/components/motion/RevealRows'
import { SectionHeading } from '@/components/ui/section-heading'
import { contentFor } from '@/lib/content'
import { cn } from '@/lib/utils/cn'
import { formatTimelinePeriod, getTimelineSorted } from '@/lib/data/timeline-data'

export default function AboutSection({ locale, site }: LocalizedProps & { site?: Site }) {
  const th = locale === 'th'
  const timeline = getTimelineSorted(locale, site?.timeline)
  const { aboutParagraphs, config } = (site?.[locale].home ?? contentFor(locale).home)

  return (
    <section id="about" className="home-block" data-walk="flask">
      <div className="container-premium">
        <SectionHeading index="04" label={th ? 'เกี่ยวกับผม' : 'About'} title={th ? 'จากห้องแล็บสู่การเขียนโค้ด' : 'From pipette to pull request'} />

        <div className="grid gap-12 lg:grid-cols-[2fr_3fr] lg:gap-20">
          <div className="space-y-5 text-lg leading-relaxed text-muted-foreground">
            {aboutParagraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <MitosisHero locale={locale} className="pixelated mx-auto w-56 max-w-full" />
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 border-y py-5 font-mono text-xs sm:text-sm">
              {config.map(({ key, value }) => (
                <div key={key} className="contents">
                  <dt className="text-accent">{key}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ))}
            </dl>
            <Link href={localPath(locale, '/about')}
              className="ed-link inline-flex items-center gap-1 text-base text-foreground"
            >
              {th ? 'อ่านประวัติฉบับเต็ม' : 'More about me'}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div>
            <p className="mb-4 font-mono text-sm text-muted-foreground">
              <span className="text-[hsl(var(--accent))]">$</span> git log --graph career
            </p>
            <LevelMap>
              <RevealRows rows="li">
                <ol>
                  {timeline.map((item, index) => {
                    const isHead = index === 0
                    return (
                      <li key={item.id} className="relative grid grid-cols-[2.25rem_1fr] py-5">
                        <span
                          className={cn(
                            'relative z-0 ml-[6px] mt-1.5 h-[10px] w-[10px] border-2 border-[hsl(var(--accent))]',
                            isHead ? 'bg-[hsl(var(--accent))]' : 'bg-background'
                          )}
                          aria-hidden="true"
                        />
                        <div className="border-b border-[hsl(var(--rule))] pb-5">
                          <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
                            <span>
                              <span className="text-[hsl(var(--accent))]">{item.commit.hash}</span>
                              {isHead && <span> (HEAD -&gt; main)</span>}
                            </span>
                            <span className="pixel-label">{th ? 'ด่าน' : 'world'} {item.commit.world}</span>
                          </p>
                          <p className="mt-1.5 font-mono text-sm text-foreground">{item.commit.message}</p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {item.title}, {item.organization} · {formatTimelinePeriod(item, locale)}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </RevealRows>
            </LevelMap>
          </div>
        </div>
      </div>
    </section>
  )
}
