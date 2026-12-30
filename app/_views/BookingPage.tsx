import { priceList } from '@/lib/studio/inbox'
import { RequestForm } from '@/components/portfolio/RequestForm'
import { liveSite } from '@/lib/journal/live'
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SectionHeading } from '@/components/ui/section-heading';
import { PageStructuredData, BreadcrumbStructuredData } from '@/components/seo/structured-data';
import { ROUTES } from '@/lib/constants/routes';
import { contentFor } from '@/lib/content'
import { localPath, type LocalizedProps } from '@/lib/i18n'

export default async function BookingPage({ locale }: LocalizedProps) {
  const site = await liveSite()
  const th = locale === 'th'
  const contact = localPath(locale, ROUTES.CONTACT)
  const { timeSlots, topics, preparation } = (site?.[locale].booking ?? contentFor(locale).booking)
  const meetingRequestHref = (duration?: string) => {
    const request = th ? 'ขอนัดคุย' : 'Meeting request'
    return contact + '?subject=' + encodeURIComponent(duration ? `${request} · ${duration}` : request)
  }

  return (
    <div className="container-premium section-padding">
      <PageStructuredData locale={locale} path="/booking" />
      <BreadcrumbStructuredData locale={locale} name={th ? 'นัดคุย' : 'Book a call'} path="/booking" />
      <SectionHeading as="h1" label={th ? 'นัดหมาย' : 'Booking'} title={th ? 'นัดเวลาคุยกัน' : 'Schedule a call'}>
        {th ? 'เลือกเวลาที่ต้องการแล้วส่งข้อความสั้น ๆ ผมจะยืนยันวันเวลาที่สะดวกตรงกัน ปกติผมตอบภายใน 24 ชั่วโมง' : 'Choose a call length and send a short request. I’ll confirm a time that works for both of us. I usually reply within 24 hours.'}
      </SectionHeading>

      <section aria-labelledby="durations" className="mb-20 sm:mb-28">
        <h2 id="durations" className="section-label mb-4">01 — {th ? 'เลือกระยะเวลา' : 'Choose a length'}</h2>
        <ul className="border-t border-[hsl(var(--rule))]">
          {timeSlots.map((slot) => (
            <li key={slot.time} className="border-b border-[hsl(var(--rule))]">
              <Link
                href={meetingRequestHref(slot.time)}
                className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 py-6 sm:grid-cols-[12rem_1fr_auto]"
              >
                <span className="font-display text-3xl tracking-tight transition-colors group-hover:text-[hsl(var(--accent))]">
                  {slot.time}
                </span>
                <span className="col-start-1 text-muted-foreground sm:col-start-2">
                  <span className="text-foreground">{slot.type}</span> — {slot.description}
                </span>
                <ArrowUpRight
                  className="col-start-2 row-start-1 h-5 w-5 text-muted-foreground transition-transform hover-motion:group-hover:-translate-y-0.5 hover-motion:group-hover:translate-x-0.5 sm:col-start-3"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-16 lg:grid-cols-2 lg:gap-20">
        <section aria-labelledby="topics">
          <h2 id="topics" className="section-label mb-4">02 — {th ? 'เรื่องที่คุยกันได้' : 'What we can discuss'}</h2>
          <dl className="border-t border-[hsl(var(--rule))]">
            {topics.map((topic) => (
              <div key={topic.title} className="border-b border-[hsl(var(--rule))] py-4">
                <dt className="font-medium">{topic.title}</dt>
                <dd className="text-sm text-muted-foreground">{topic.description}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="preparation">
          <h2 id="preparation" className="section-label mb-4">03 — {th ? 'เตรียมตัวก่อนคุย' : 'Before we meet'}</h2>
          <dl className="border-t border-[hsl(var(--rule))]">
            {preparation.map((item) => (
              <div key={item.title} className="border-b border-[hsl(var(--rule))] py-4">
                <dt className="font-medium">{item.title}</dt>
                <dd className="text-sm text-muted-foreground">{item.description}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {site?.settings.requests && <RequestForm th={th} prices={site.settings.prices} version={priceList(site.settings)}/>}
      <Link
        href={meetingRequestHref()}
        className="mt-16 inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 text-sm text-background transition-opacity hover:opacity-85"
      >
        {th ? 'ส่งคำขอนัดหมาย' : 'Send a meeting request'}
        <ArrowUpRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
