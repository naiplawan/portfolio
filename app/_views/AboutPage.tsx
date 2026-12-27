import AboutMe from '@/components/portfolio/AboutMe';
import Timeline from '@/components/portfolio/Timeline';
import ContactSection from '@/components/sections/ContactSection';
import { BreadcrumbStructuredData } from '@/components/seo/structured-data';
import type { LocalizedProps } from '@/lib/i18n'

export default function AboutPage({ locale }: LocalizedProps) {
  const th = locale === 'th'
  return (
    <>
      <BreadcrumbStructuredData locale={locale} name={th ? 'เกี่ยวกับผม' : 'About'} path="/about" />
      <AboutMe locale={locale} />
      <Timeline locale={locale} />
      <ContactSection locale={locale} />
    </>
  );
}
