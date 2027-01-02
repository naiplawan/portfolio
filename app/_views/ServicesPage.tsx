import { liveSite } from '@/lib/journal/live'
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SectionHeading } from '@/components/ui/section-heading';
import { BreadcrumbStructuredData, JsonLd } from '@/components/seo/structured-data';
import { SOCIAL_LINKS } from '@/lib/constants';
import { ROUTES } from '@/lib/constants/routes';
import { serviceCatalog } from '@/lib/service-schema'
import { servicePath } from '@/lib/content/services'
import { contentFor } from '@/lib/content'
import { localPath, type LocalizedProps } from '@/lib/i18n'

export default async function ServicesPage({ locale }: LocalizedProps) {
  const site = await liveSite()
  const th = locale === 'th'
  const contact = localPath(locale, ROUTES.CONTACT)
  const { offers, process } = (site?.[locale].services ?? contentFor(locale).services)

  return (
    <>
      <JsonLd data={serviceCatalog(locale, offers)} />
      <BreadcrumbStructuredData locale={locale} name={th ? 'บริการ' : 'Services'} path="/services" />
      <section className="container-premium pt-[clamp(4rem,10vw,8rem)]">
        <SectionHeading as="h1" label={th ? 'บริการ' : 'Services'} title={th ? 'บริการทำเว็บไซต์และเว็บแอป' : 'Web development services'}>
          {th ? 'ผมเป็นนักพัฒนาเว็บในกรุงเทพฯ รับทำเว็บไซต์ธุรกิจ เว็บแอป และระบบหลังบ้าน เลือกดูตัวอย่างงาน สิ่งที่จะได้รับ และข้อมูลที่ควรเตรียมก่อนขอราคา' : 'I’m a frontend developer in Bangkok. I build business websites, interactive web apps and internal tools. Compare the deliverables, see a working example and find out what to include in your brief.'}
        </SectionHeading>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          <Link href={contact} className="inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 text-background transition-opacity hover:opacity-85 motion-safe:active:translate-y-px">
            {th ? 'ปรึกษาโปรเจกต์' : 'Discuss your project'} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href={localPath(locale, ROUTES.BOOKING)} className="ed-link">{th ? 'นัดคุย' : 'Book a call'}</Link>
          {SOCIAL_LINKS.line && (
            <a href={SOCIAL_LINKS.line} target="_blank" rel="noopener noreferrer" className="ed-link">{th ? 'ทักทาง LINE' : 'Chat on LINE'}</a>
          )}
        </div>
      </section>

      <section className="container-premium section-padding">
        <SectionHeading index="01" label={th ? 'รูปแบบงาน' : 'Offer'} title={th ? 'งานที่ผมช่วยคุณได้' : 'What I can help you ship'} />
        <ol className="border-t border-[hsl(var(--rule))]">
          {offers.map((service, index) => (
            <li key={service.title} className="grid gap-6 border-b border-[hsl(var(--rule))] py-10 md:grid-cols-[1fr_2fr] md:gap-12">
              <div>
                <span className="pixel-label text-[hsl(var(--accent))]">0{index + 1}</span>
                <h3 className="mt-3 font-display text-3xl tracking-tight">
                  <Link className="hover:text-accent" href={servicePath(service, locale)}>{service.title}</Link>
                </h3>
                <Link href={servicePath(service, locale)} className="ed-link mt-3 inline-flex min-h-11 items-center gap-2 text-sm">
                  {th ? 'รายละเอียดและคำถามที่พบบ่อย' : 'Scope and common questions'}
                  <span className="sr-only">{service.title}</span><ArrowUpRight size={15} aria-hidden />
                </Link>
              </div>
              <div>
                <dl className="space-y-5 leading-relaxed">
                  {service.startingPrice && <div><dt className="mono-tag mb-1">{th ? 'ราคาเริ่มต้น' : 'Starting price'}</dt><dd className="font-medium">{service.startingPrice}</dd></div>}
                  <div><dt className="mono-tag mb-1">{th ? 'เหมาะกับ' : 'For'}</dt><dd className="text-muted-foreground">{service.suitableFor}</dd></div>
                  <div><dt className="mono-tag mb-1">{th ? 'สิ่งที่ได้รับ' : 'You receive'}</dt><dd>{service.deliverable}</dd></div>
                </dl>
                <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
                  {service.features.map((feature) => <li key={feature} className="flex gap-3"><span aria-hidden="true">–</span><span>{feature}</span></li>)}
                </ul>
                <p className="mt-6 text-sm leading-relaxed"><span className="mono-tag mr-2">{th ? 'ตัวอย่าง' : 'Example'}</span><Link href={localPath(locale, service.exampleHref)} className="ed-link">{service.exampleName}</Link></p>
                <Link href={contact + '?subject=' + encodeURIComponent((th ? 'สนใจ' : 'Enquiry · ') + service.title)} className="ed-link mt-6 inline-flex items-center gap-1 text-sm">
                  {th ? 'ปรึกษาเรื่อง' : 'Discuss '}{service.title.toLowerCase()} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-premium pb-[clamp(4rem,10vw,8rem)]">
        <SectionHeading index="02" label={th ? 'วิธีทำงาน' : 'Process'} title={th ? 'ขั้นตอนการทำงาน' : 'How a project runs'}>
          {th ? 'ราคาเริ่มต้นเป็นราคาสำหรับงานขอบเขตเล็กที่สุด ใบเสนอราคาจะระบุค่าใช้จ่ายจริง วันส่งมอบ และข้อตกลงในการดูแลระบบหลังส่งงาน' : 'Starting prices cover the smallest scope. The proposal confirms the final price, delivery dates and any ongoing support.'}
        </SectionHeading>
        <ol className="grid border-t border-[hsl(var(--rule))] sm:grid-cols-2 lg:grid-cols-4">
          {process.map((item, index) => (
            <li key={item.title} className="border-b border-[hsl(var(--rule))] py-6 sm:pr-8 lg:border-b-0">
              <span className="font-pixel text-3xl text-[hsl(var(--accent))]">{String(index + 1).padStart(2, '0')}</span>
              <h3 className="mt-3 font-medium">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
