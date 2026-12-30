import { liveSite } from '@/lib/journal/live'
import AboutMe from '@/components/portfolio/AboutMe';
import Timeline from '@/components/portfolio/Timeline';
import ContactSection from '@/components/sections/ContactSection';
import { PageStructuredData, BreadcrumbStructuredData } from '@/components/seo/structured-data';
import type { LocalizedProps } from '@/lib/i18n'

export default async function AboutPage({ locale }: LocalizedProps) {
  const th = locale === 'th'
  return (
    <>
      <PageStructuredData locale={locale} path="/about" />
      <BreadcrumbStructuredData locale={locale} name={th ? 'เกี่ยวกับผม' : 'About'} path="/about" />
      <AboutMe locale={locale} />
      <Timeline locale={locale} />
      <ContactSection contact={(await liveSite())?.contact} locale={locale} />
    </>
  );
}
