import { photoPath } from '@/lib/data/featured-projects'
import { liveSite } from '@/lib/journal/live'
import { IntentLink } from '@/components/ui/intent-link'
import { ArrowUpRight } from 'lucide-react'
import { ProjectList } from '@/components/projects/ProjectList'
import { PageStructuredData, BreadcrumbStructuredData, ProjectsStructuredData } from '@/components/seo/structured-data'
import { SectionHeading } from '@/components/ui/section-heading'
import { getProjectArchive } from '@/lib/data/projects-data'
import { getProjectStories } from '@/lib/data/featured-projects'
import { GITHUB_USERNAME } from '@/lib/github-api'
import { localPath, type Locale } from '@/lib/i18n'

export default async function ProjectsPage({ locale = 'en' }: { locale?: Locale } = {}) {
  const site = await liveSite()
  const { projects, source } = await getProjectArchive(locale, site)
  const th = locale === 'th'
  const stories = getProjectStories(locale, site)
  const empty = source === 'github'
    ? (th ? 'ยังไม่มีโปรเจกต์สาธารณะ' : 'No public repositories to show.')
    : (th ? 'ยังไม่มีข้อมูลที่บันทึกไว้' : 'No saved projects are available.')

  return (
    <div className="container-premium section-padding">
      <SectionHeading as="h1" label={th ? 'ผลงาน' : 'Work'} title={th ? 'โปรเจกต์สาธารณะ' : 'Public projects'}>
        {source === 'github'
          ? (th ? 'โปรเจกต์สาธารณะบน GitHub ที่ผมสร้างเอง เรียงจากที่อัปเดตล่าสุด' : 'My public, non-fork repositories from GitHub, ordered by recent activity.')
          : (th ? 'ขณะนี้เชื่อมต่อ GitHub ไม่ได้ หน้านี้แสดงโปรเจกต์ที่บันทึกไว้ในเว็บ' : 'GitHub is temporarily unavailable. This page shows saved project details when available.')}
      </SectionHeading>

      {!!site?.settings.showcases.length && <section className="mb-12 grid gap-8 md:grid-cols-2">
        {site.settings.showcases.map((p,i) => <a key={i} href={p.url} target="_blank" rel="noreferrer" className="group border-t pt-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.photo && <img src={photoPath(p.photo)} width={1200} height={630} alt="" loading="lazy" />}
          <h2 className="my-3 text-2xl group-hover:text-accent">{p.title} ↗</h2><p>{p[locale]}</p>
        </a>)}
      </section>}
      {projects.length === 0 && (
        <p className="border-y py-10 text-muted-foreground">
          {empty}{' '}
          <a href={`https://github.com/${encodeURIComponent(GITHUB_USERNAME)}`} target="_blank" rel="noopener noreferrer" className="ed-link text-foreground">
            {th ? 'ดูโปรไฟล์ GitHub' : 'View GitHub profile'}
          </a>
        </p>
      )}
      {stories.length > 0 && (
        <nav aria-label={th ? 'กรณีศึกษา' : 'Case studies'} className="mb-10 mt-6 flex flex-wrap items-center gap-x-6 gap-y-1">
          <p className="section-label">{th ? 'กรณีศึกษา' : 'Case studies'}</p>
          {stories.map(p => (
            <IntentLink key={p.slug} href={localPath(locale, '/projects/' + p.slug)} className="ed-link inline-flex min-h-11 items-center gap-1 text-sm">
              {p.title} <ArrowUpRight aria-hidden size={15} />
            </IntentLink>
          ))}
        </nav>
      )}
      {projects.length > 0 && <ProjectList projects={projects} locale={locale} />}
      <PageStructuredData locale={locale} path="/projects" />
      <BreadcrumbStructuredData name={th ? 'ผลงาน' : 'Projects'} path="/projects" locale={locale} />
      <ProjectsStructuredData projects={projects} locale={locale} />
    </div>
  )
}
