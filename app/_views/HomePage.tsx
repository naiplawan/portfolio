import { liveSite } from '@/lib/journal/live'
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
  const site = await liveSite()
  const articles = await liveArticles(locale)
  const featured = getFeaturedProjects(locale, site)
  const cafe = featured.find(p => p.slug === 'perd-wai')
  return (
    <>
      <ProfilePageStructuredData locale={locale} />
      <DeveloperHero site={site} locale={locale} />
      <ProjectsSection locale={locale} featured={featured} />
      {cafe && <div className="container-premium"><CafePlayground locale={locale} liveUrl={cafe.liveUrl} /></div>}
      <DnaDivider />
      <Measurements locale={locale} articles={articles} />
      <SkillsSection site={site} locale={locale} />
      <DnaDivider />
      <AboutSection site={site} locale={locale} />
      <JournalSection locale={locale} articles={articles} />
      {!!site?.settings.testimonials.length && <section className="container-premium home-block">
        <h2 className="text-3xl">{locale === 'th' ? 'เสียงจากลูกค้า' : 'Client feedback'}</h2>
        {site.settings.testimonials.map((review,i) => <figure className="mt-6 border-t py-5" key={i}>
          <blockquote className="text-xl">{review[locale]}</blockquote>
          <figcaption className="mt-3 text-accent">{review.name}</figcaption>
        </figure>)}
      </section>}
      <FaqSection site={site} locale={locale} />
      <ContactSection contact={site?.contact} locale={locale} index="07" />
    </>
  )
}
