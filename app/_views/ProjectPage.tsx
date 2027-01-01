import { CaseWalk } from '@/components/projects/CaseWalk'
import { liveSite } from '@/lib/journal/live'
import Link from 'next/link'
import { IntentLink } from '@/components/ui/intent-link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { ProjectPreview } from '@/components/projects/ProjectPreview'
import { CafePlayground } from '@/components/projects/CafePlayground'
import { BreadcrumbStructuredData, JsonLd } from '@/components/seo/structured-data'
import { getProjectStories } from '@/lib/data/featured-projects'
import { localPath, type Locale } from '@/lib/i18n'
import { SCHEMA_IDS } from '@/lib/seo'
import { serviceForProject, servicePath } from '@/lib/content/services'
import { SITE_URL } from '@/lib/constants'

export default async function ProjectPage({ slug, locale }: { slug: string; locale: Locale }) {
  const site = await liveSite()
  const th = locale === 'th'
  const projects = getProjectStories(locale, site)
  const index = projects.findIndex(p => p.slug === slug)
  const p = projects[index]
  if (!p) notFound()
  const next = projects[(index + 1) % projects.length]
  const path = '/projects/' + slug
  const url = SITE_URL + localPath(locale, path)
  const service = site ? site[locale].services.offers.find(o => o.exampleHref === '/projects/' + slug) : serviceForProject(slug, locale)
  const parent = { name: th ? 'ผลงาน' : 'Projects', path: '/projects' }
  const study = 'screenshot' in p ? p : undefined
  const entries = [
    [th ? 'โจทย์' : 'The problem', p.problemStatement],
    [th ? 'วิธีแก้' : 'Approach', p.solution],
    ...(study ? [
      [th ? 'ส่วนที่ผมทำ' : 'My contribution', study.contribution],
      [th ? 'การตัดสินใจสำคัญ' : 'Key decision', study.designDecision],
      [th ? 'ผลลัพธ์' : 'Result', study.businessImpact.businessOutcome],
    ] : []),
  ]
  const alt = study?.screenshot.alt ?? p.description

  return (
    <article className="container-premium pb-20 pt-8 sm:pt-14">
      <BreadcrumbStructuredData name={p.title} path={path} locale={locale} parent={parent} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'CreativeWork',
        '@id': url + '#case-study', mainEntityOfPage: url, isPartOf: { '@id': SCHEMA_IDS.website },
        headline: p.headline, keywords: p.technologies,
        name: p.title, inLanguage: locale, description: p.description, author: { '@id': SCHEMA_IDS.person },
        url, image: SITE_URL + p.image,
        about: { '@type': 'SoftwareSourceCode', name: p.title, codeRepository: p.githubUrl },
      }} />
      <IntentLink href={localPath(locale, parent.path)} className="ed-link inline-flex min-h-11 items-center gap-2 text-sm">
        <ArrowLeft size={16} aria-hidden /> {parent.name}
      </IntentLink>
      <header className="mb-9 mt-6 border-t border-foreground pt-4">
        <p className="font-mono text-sm text-accent">{p.label} / {p.completedYear}</p>
        <h1 className="my-4 text-[clamp(3rem,7vw,5rem)] leading-none">{p.title}</h1>
        <p className="max-w-3xl text-pretty text-lg leading-relaxed text-muted-foreground sm:text-xl">{p.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm sm:gap-x-6">
          {slug === 'perd-wai' && <a className="primary-link" href="#playground">{th ? 'ลองคำนวณ' : 'Try the simulator'} ↓</a>}
          {p.liveUrl && <a className="ed-link inline-flex min-h-11 items-center gap-1" href={p.liveUrl} target="_blank" rel="noopener noreferrer">
            {th ? 'เปิดเว็บไซต์' : 'Live site'} <ArrowUpRight size={16} aria-hidden />
          </a>}
          <a className="ed-link inline-flex min-h-11 items-center gap-1" href={p.githubUrl} target="_blank" rel="noopener noreferrer">
            {th ? 'ดูโค้ด' : 'Source'} <ArrowUpRight size={16} aria-hidden />
          </a>
        </div>
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="min-w-0 lg:sticky lg:top-24">
          <ProjectPreview eager slug={slug} src={p.image} title={p.title} locale={locale}
            alt={alt} width={study?.screenshot.width} height={study?.screenshot.height} />
          <p className="text-pretty text-xs leading-relaxed text-muted-foreground">{study?.screenshot.caption ?? p.label}</p>
          <p className="mt-4 font-mono text-xs leading-relaxed">{p.technologies.join(' · ')}</p>
        </div>
        <div>
          <h2 className="mb-7 text-balance text-3xl leading-tight">{p.headline}</h2>
          <CaseWalk entries={entries} th={th}/>
        </div>
      </div>
      {slug === 'perd-wai' && <CafePlayground locale={locale} liveUrl={p.liveUrl} />}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-5 border-t border-foreground pt-6">
        <Link href={localPath(locale, '/contact?subject=' + encodeURIComponent((th ? 'สนใจงานลักษณะเดียวกับ ' : 'A project like ') + p.title))} className="primary-link">
          {th ? 'คุยเรื่องโปรเจกต์ของคุณ' : 'Discuss a similar project'} <ArrowUpRight size={16} aria-hidden />
        </Link>
        {service && <Link className="ed-link inline-flex min-h-11 items-center gap-1" href={servicePath(service, locale)}>
          {service.title} <ArrowUpRight size={16} aria-hidden />
        </Link>}
        {projects.length > 1 &&
          <IntentLink href={localPath(locale, '/projects/' + next.slug)} className="ed-link inline-flex min-h-11 items-center gap-2">
            {th ? 'ถัดไป' : 'Next'} · {next.title} <ArrowRight aria-hidden size={16} />
          </IntentLink>}
      </div>
    </article>
  )
}
