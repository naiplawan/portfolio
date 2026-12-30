import { PageStructuredData, BreadcrumbStructuredData } from '@/components/seo/structured-data'
import { liveSite } from '@/lib/journal/live'
import ContactPage from '@/app/_views/ContactPage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/contact', 'th')
}

export default async function Page() {
  return (
    <>
      <PageStructuredData locale="th" path="/contact" />
      <BreadcrumbStructuredData name="ติดต่อ" path="/contact" locale="th" />
      <ContactPage contact={(await liveSite())?.contact} locale="th" />
    </>
  )
}
