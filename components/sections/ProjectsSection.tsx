import { IntentLink } from '@/components/ui/intent-link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { ProjectPreview } from '@/components/projects/ProjectPreview'
import type { getFeaturedProjects } from '@/lib/data/featured-projects'
import { localPath, type LocalizedProps } from '@/lib/i18n'

export default function ProjectsSection({ locale, featured }: LocalizedProps & { featured: ReturnType<typeof getFeaturedProjects> }) {
  const th = locale === 'th'
  return (
    <section id="projects" className="container-premium" aria-labelledby="work-title" data-walk="laptop">
      <div className="work-heading flex items-center justify-between gap-3 border-t border-foreground">
        <h2 id="work-title" className="pixel-label text-accent">{th ? 'ผลงานเด่น' : 'Selected work'}</h2>
        <IntentLink href={localPath(locale, '/projects')} className="ed-link inline-flex min-h-11 items-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
          {th ? 'ผลงานทั้งหมด' : 'All projects'} <ArrowUpRight size={16} aria-hidden />
        </IntentLink>
      </div>
      <ol>
        {featured.map((p, index) => {
          const url = localPath(locale, `/projects/${p.slug}`)
          const demo = p.slug === 'perd-wai'
          return (
            <li key={p.slug} id={`project-${p.slug}`} className="work-row">
              <div className="work-intro">
                <p className="font-mono text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium text-accent">EXP–{String(index + 1).padStart(2, '0')}</span><span className="hidden md:inline"> / </span> <span>{p.label}</span>
                </p>
                <h3 className="mt-2 text-[clamp(2.375rem,4vw,3.25rem)] leading-none tracking-[-0.045em]">
                  <IntentLink href={url} className="hover:text-accent">{p.title}</IntentLink>
                </h3>
              </div>
              <ProjectPreview eager={index === 0} slug={p.slug} src={p.image} title={p.title} locale={locale}
                alt={p.screenshot.alt} width={p.screenshot.width} height={p.screenshot.height} />
              <div className="work-story">
                <p className="mb-2 text-balance font-display text-[1.375rem] font-semibold leading-tight tracking-tight">{p.headline}</p>
                <p className="text-pretty leading-relaxed text-muted-foreground">{p.description}</p>
                <p className="mt-4 font-mono text-xs leading-relaxed text-muted-foreground">{p.technologies.slice(0, 4).join(' · ')}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 text-sm font-medium sm:gap-x-6">
                  <IntentLink href={url} className="ed-link inline-flex min-h-11 items-center gap-1 text-accent">
                    {th ? 'อ่านกรณีศึกษา' : 'Case study'} <ArrowRight size={16} aria-hidden />
                  </IntentLink>
                  {demo ? (
                    <a href="#playground" className="ed-link inline-flex min-h-11 items-center gap-1">
                      {th ? 'ลองคำนวณ' : 'Try the simulator'} ↓
                    </a>
                  ) : p.liveUrl && (
                    <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="ed-link inline-flex min-h-11 items-center gap-1">
                      {th ? 'เปิดเว็บไซต์' : 'Live site'} <ArrowUpRight size={16} aria-hidden />
                    </a>
                  )}
                  <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="ed-link inline-flex min-h-11 items-center gap-1">
                    {th ? 'ดูโค้ด' : 'Source'} <ArrowUpRight size={16} aria-hidden />
                  </a>
                </div>
                <details className="decision mt-3 border-t">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-medium">
                    {th ? 'เหตุผลที่ออกแบบแบบนี้' : 'Why I built it this way'}
                  </summary>
                  <p className="pb-3 text-pretty text-sm leading-relaxed text-muted-foreground">{p.designDecision}</p>
                </details>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
