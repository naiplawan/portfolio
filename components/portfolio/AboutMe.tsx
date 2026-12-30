import { liveSite } from '@/lib/journal/live'
import { SectionHeading } from '@/components/ui/section-heading'
import type { LocalizedProps } from '@/lib/i18n'
import { contentFor } from '@/lib/content'

export default async function AboutMe({ locale }: LocalizedProps) {
  const site = await liveSite()
  const th = locale === 'th'
  const { paragraphs, capabilities } = (site?.[locale].about ?? contentFor(locale).about)
  return (
    <section className="section-padding">
      <div className="container-premium">
        <SectionHeading as="h1" label={th ? 'เกี่ยวกับผม' : 'About'} title={th ? 'พัฒนาเว็บโดยเริ่มจากคนใช้งาน' : 'Product-minded frontend development'} />

        <div className="grid gap-12 lg:grid-cols-[3fr_2fr] lg:gap-20">
          <div className="space-y-6 text-xl leading-relaxed">
            {paragraphs.map((paragraph, index) => (
              <p key={paragraph} className={index > 0 ? 'text-muted-foreground' : undefined}>
                {paragraph}
              </p>
            ))}
          </div>

          <dl className="border-t border-[hsl(var(--rule))]">
            {capabilities.map(({ title, description }) => (
              <div key={title} className="border-b border-[hsl(var(--rule))] py-5">
                <dt className="section-label mb-2">{title}</dt>
                <dd className="leading-relaxed text-muted-foreground">{description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
