import { BreadcrumbStructuredData } from '@/components/seo/structured-data'
import ContactPage from '@/app/_views/ContactPage'
import { pageSeo } from '@/lib/seo'

export const metadata = pageSeo('/contact', 'en')

export default function Page() {
  return (
    <>
      <BreadcrumbStructuredData name="Contact" path="/contact" locale="en" />
      <ContactPage locale="en" />
    </>
  )
}
