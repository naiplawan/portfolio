import { PageStructuredData, BreadcrumbStructuredData } from '@/components/seo/structured-data'
import { liveSite } from '@/lib/journal/live'
import ContactPage from '@/app/_views/ContactPage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/contact', 'en')
}

export default async function Page() {
  return (
    <>
      <PageStructuredData locale="en" path="/contact" />
      <BreadcrumbStructuredData name="Contact" path="/contact" locale="en" />
      <ContactPage contact={(await liveSite())?.contact} locale="en" />
    </>
  )
}
