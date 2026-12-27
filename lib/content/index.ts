import archiveTh from '@/content/th/archive.json'
import aboutTh from '@/content/th/about.json'
import bookingTh from '@/content/th/booking.json'
import faqTh from '@/content/th/faq.json'
import homeTh from '@/content/th/home.json'
import seoTh from '@/content/th/seo.json'
import servicesTh from '@/content/th/services.json'
import type { Locale } from '@/lib/i18n'

import aboutJson from '@/content/about.json'
import bookingJson from '@/content/booking.json'
import faqJson from '@/content/faq.json'
import homeJson from '@/content/home.json'
import projectOverridesJson from '@/content/project-overrides.json'
import seoJson from '@/content/seo.json'
import servicesJson from '@/content/services.json'
import siteJson from '@/content/site.json'
import timelineJson from '@/content/timeline.json'
import {
  archiveSchema,
  aboutSchema,
  bookingSchema,
  faqSchema,
  homeSchema,
  projectOverridesSchema,
  seoSchema,
  servicesSchema,
  siteSchema,
  timelineSchema,
} from './schemas'

/** Validated content edited in the Keystatic admin (`/keystatic`). Server-only. */
export const SITE = siteSchema.parse(siteJson)
export const SEO = seoSchema.parse(seoJson)
export const FAQ = faqSchema.parse(faqJson)
export const ARCHIVE_TH = archiveSchema.parse(archiveTh)
export const PROJECT_OVERRIDES = projectOverridesSchema.parse(projectOverridesJson)
export const HOME = homeSchema.parse(homeJson)
export const ABOUT = aboutSchema.parse(aboutJson)
export const TIMELINE = timelineSchema.parse(timelineJson)
export const SERVICES = servicesSchema.parse(servicesJson)
export const BOOKING = bookingSchema.parse(bookingJson)

const content = {
  en: { about: ABOUT, booking: BOOKING, faq: FAQ, home: HOME, seo: SEO, services: SERVICES },
  th: {
    about: aboutSchema.parse(aboutTh),
    booking: bookingSchema.parse(bookingTh),
    faq: faqSchema.parse(faqTh),
    home: homeSchema.parse(homeTh),
    seo: seoSchema.parse(seoTh),
    services: servicesSchema.parse(servicesTh),
  },
}

export const contentFor = (locale: Locale) => content[locale]
