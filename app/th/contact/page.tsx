import { PageStructuredData, BreadcrumbStructuredData } from '@/components/seo/structured-data'
import ContactPage from '@/app/_views/ContactPage'
import { pageSeo } from '@/lib/seo'

export const metadata = pageSeo('/contact', 'th')

export default function Page() {
  return (
    <>
      <PageStructuredData locale="th" path="/contact" />
      <BreadcrumbStructuredData name="ติดต่อ" path="/contact" locale="th" />
      <ContactPage locale="th" />
    </>
  )
}
