import { contentFor, SITE } from '@/lib/content'
import type { Locale } from '@/lib/i18n'

export interface FaqItem {
  question: string
  answer: string
}

/** The visible copy is also used verbatim for FAQPage and llms.txt. */
export function faqFor(locale: Locale): readonly FaqItem[] {
  const { faq, seo } = contentFor(locale)
  return faq.items.map(({ question, usePersonSummary, answer }) => ({
    question,
    answer: usePersonSummary ? seo.personSummary : answer.replaceAll('{{email}}', () => SITE.email),
  }))
}

export const FAQ_ITEMS = faqFor('en')
