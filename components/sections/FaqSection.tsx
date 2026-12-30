import type { Site } from '@/lib/studio/control'
import { FaqStructuredData } from '@/components/seo/structured-data'
import { SectionHeading } from '@/components/ui/section-heading'
import { faqFor } from '@/lib/data/faq-data'
import type { LocalizedProps } from '@/lib/i18n'

export default function FaqSection({ locale, site }: LocalizedProps & { site?: Site }) {
  const th = locale === 'th'
  const items = (site?.[locale].faq ?? faqFor(locale))
  return (
    <section id="faq" className="home-block container-premium" aria-labelledby="faq-title" data-walk="book">
      <SectionHeading index="06" label="FAQ" title={<span id="faq-title">{th ? 'คำถามที่พบบ่อย' : 'Quick answers'}</span>} />
      {items.map(({ question, answer }, index) => (
        <details key={question} id={'faq-' + (index + 1)} className="scroll-mt-24 decision border-t last-of-type:border-b">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-lg font-medium tracking-tight">
            {question}
          </summary>
          <p className="max-w-3xl break-words pb-6 leading-relaxed text-muted-foreground">{answer}</p>
        </details>
      ))}
      <FaqStructuredData items={items} locale={locale} />
    </section>
  )
}
