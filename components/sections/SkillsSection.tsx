import type { Site } from '@/lib/studio/control'
import { localPath, type LocalizedProps } from '@/lib/i18n'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { RevealRows } from '@/components/motion/RevealRows'
import { SectionHeading } from '@/components/ui/section-heading'
import { contentFor } from '@/lib/content'

export default function SkillsSection({ locale, site }: LocalizedProps & { site?: Site }) {
  const th = locale === 'th'
  const { capabilities } = (site?.[locale].home ?? contentFor(locale).home)
  return (
    <section className="home-block" id="skills" data-walk="wrench">
      <div className="container-premium">
        <SectionHeading index="03" label={th ? 'ทักษะ' : 'Capabilities'} title={th ? 'งานที่ผมทำและเครื่องมือที่ใช้' : 'What I build, and where'} />

        <RevealRows rows=".capability">
          <div className="grid gap-x-12 sm:grid-cols-2">
            {capabilities.map((capability) => (
              <section key={capability.name} className="capability border-t border-[hsl(var(--rule))] py-6">
                <h3 className="font-display text-2xl tracking-tight">{capability.name}</h3>
                <p className="mt-3 font-mono text-xs leading-relaxed text-[hsl(var(--accent))]">{capability.tools}</p>
                <p className="mt-4 leading-relaxed text-muted-foreground">{capability.evidence}</p>
                <Link href={localPath(locale, capability.href)} className="ed-link mt-5 inline-flex items-center gap-1 text-sm">
                  {capability.link}
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </section>
            ))}
          </div>
        </RevealRows>
      </div>
    </section>
  )
}
