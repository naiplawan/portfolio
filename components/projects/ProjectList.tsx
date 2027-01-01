import { IntentLink } from '@/components/ui/intent-link'
import { ArrowUpRight } from 'lucide-react'
import { RevealRows } from '@/components/motion/RevealRows'
import { PixelSprite } from '@/components/pixel/PixelSprite'
import { ICONS, type IconName } from '@/components/pixel/sprites'
import { localPath, type Locale } from '@/lib/i18n'
import type { Project } from '@/lib/types/types'

const CATEGORY_ICON: Record<Project['category'], IconName> = {
  web: 'globe',
  mobile: 'phone',
  backend: 'server',
  fullstack: 'server',
  enterprise: 'server',
  ai: 'chip',
  gaming: 'gamepad',
  tools: 'flask',
  wellness: 'flask',
  other: 'flask',
}

const STATUS_RESULT: Record<Project['status'], string> = {
  live: 'Active',
  development: 'In progress',
  archived: 'Archived',
}

function ProjectRow({ project, index, locale }: { project: Project & { slug?: string }; index: number; locale: Locale }) {
  const th = locale === 'th'
  const primaryUrl = project.liveUrl ?? project.githubUrl

  return (
    <li className="group grid grid-cols-[2.75rem_1fr] gap-x-4 border-b border-[hsl(var(--rule))] py-8 sm:grid-cols-[4.5rem_1fr_auto] sm:gap-x-8 sm:py-10">
      <div className="flex flex-col items-start gap-3 pt-1">
        <span className="pixel-border inline-flex p-1.5 text-[hsl(var(--rule))] transition-[color,transform] duration-200 [transition-timing-function:steps(2)] hover-motion:group-hover:-translate-y-1 group-hover:text-[hsl(var(--accent))]">
          <PixelSprite sprite={ICONS[CATEGORY_ICON[project.category]]} className="h-6 w-6 sm:h-8 sm:w-8" />
        </span>
        <span className="whitespace-nowrap font-mono text-xs text-muted-foreground">
          <span className="hidden sm:inline">EXP–</span>{String(index + 1).padStart(2, '0')}
        </span>
      </div>

      <div className="min-w-0">
        <h2 className="font-display text-[clamp(1.5rem,3.5vw,2.25rem)] font-semibold leading-tight tracking-tight">
          <a
            href={primaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[hsl(var(--accent))]"
          >
            {project.title}
            <ArrowUpRight
              className="ml-2 inline-block h-5 w-5 align-middle text-muted-foreground transition-transform hover-motion:group-hover:-translate-y-0.5 hover-motion:group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </a>
        </h2>

        <dl className="mt-3 grid max-w-2xl gap-x-5 gap-y-3 text-sm sm:mt-4 sm:grid-cols-[6.5rem_1fr] sm:gap-y-2">
          <dt className="sr-only sm:not-sr-only sm:pt-0.5"><span className="mono-tag">{th ? 'รายละเอียด' : 'overview'}</span></dt>
          <dd className="leading-relaxed text-muted-foreground">{project.description}</dd>
          {project.technologies.length > 0 && (
            <>
              <dt className="sr-only sm:not-sr-only sm:pt-0.5"><span className="mono-tag">{th ? 'เครื่องมือ' : 'method'}</span></dt>
              <dd className="font-mono text-xs leading-relaxed text-foreground sm:pt-0.5">
                {project.technologies.slice(0, 5).join(' · ')}
              </dd>
            </>
          )}
          {project.businessImpact && (
            <>
              <dt className="mono-tag pt-0.5">{th ? 'ผลลัพธ์' : 'result'}</dt>
              <dd className="leading-relaxed text-foreground">{project.businessImpact.businessOutcome}</dd>
            </>
          )}
          <dt className="sr-only sm:not-sr-only sm:pt-0.5"><span className="mono-tag">{th ? 'ลิงก์' : 'links'}</span></dt>
          <dd className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {(project.slug || project.status === 'archived') && (
              <span className="font-mono text-xs text-muted-foreground">
                {th ? { live: 'ใช้งานได้', development: 'กำลังพัฒนา', archived: 'เก็บถาวร' }[project.status] : STATUS_RESULT[project.status]}
              </span>
            )}
            {project.slug && (
              <IntentLink href={localPath(locale, '/projects/' + project.slug)} className="ed-link text-accent">
                {th ? 'อ่านกรณีศึกษา' : 'Case study'}
              </IntentLink>
            )}
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ed-link"
            >
              {th ? 'ซอร์สโค้ด' : 'Source'}
            </a>
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ed-link"
              >
                {th ? 'เปิดเว็บไซต์' : 'Live site'}
              </a>
            )}
          </dd>
        </dl>
      </div>

      <span className="mono-tag col-start-2 mt-4 sm:col-start-3 sm:mt-0 sm:pt-3">
        {project.completedYear}
      </span>
    </li>
  )
}

export function ProjectList({ projects, locale }: { projects: readonly Project[]; locale: Locale }) {
  return (
    <RevealRows rows="li">
      <ol className="border-t border-[hsl(var(--rule))]">
        {projects.map((project, index) => (
          <ProjectRow locale={locale} key={project.id} project={project} index={index} />
        ))}
      </ol>
    </RevealRows>
  )
}
