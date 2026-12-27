import '@/app/home.css'
import { ProfilePageStructuredData } from '@/components/seo/structured-data'
import { DnaDivider } from '@/components/motion/DnaDivider'
import { CafePlayground } from '@/components/projects/CafePlayground'
import DeveloperHero from '@/components/sections/DeveloperHero'
import ProjectsSection from '@/components/sections/ProjectsSection'
import SkillsSection from '@/components/sections/SkillsSection'
import AboutSection from '@/components/sections/AboutSection'
import ContactSection from '@/components/sections/ContactSection'
import FaqSection from '@/components/sections/FaqSection'
import { JournalSection, Measurements } from '@/components/sections/JournalSection'
import { liveArticles } from '@/lib/journal/live'
import { getFeaturedProjects } from '@/lib/data/featured-projects'
import type { Locale } from '@/lib/i18n'

export default async function HomePage({ locale = 'en' }: { locale?: Locale } = {}) {
  const articles = await liveArticles(locale)
  const featured = getFeaturedProjects(locale)
  const cafe = featured.find(p => p.slug === 'perd-wai')
  return (
    <>
      <ProfilePageStructuredData locale={locale} />
      <DeveloperHero locale={locale} />
      <ProjectsSection locale={locale} featured={featured} />
      {cafe && <div className="container-premium"><CafePlayground locale={locale} liveUrl={cafe.liveUrl} /></div>}
      <DnaDivider />
      <Measurements locale={locale} articles={articles} />
      <SkillsSection locale={locale} />
      <DnaDivider />
      <AboutSection locale={locale} />
      <JournalSection locale={locale} articles={articles} />
      <FaqSection locale={locale} />
      <ContactSection locale={locale} index="07" />
    </>
  )
}
