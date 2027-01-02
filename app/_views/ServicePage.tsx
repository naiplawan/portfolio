import { liveSite } from '@/lib/journal/live'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Link2 } from 'lucide-react'
import { ProjectPreview } from '@/components/projects/ProjectPreview'
import { BreadcrumbStructuredData, JsonLd } from '@/components/seo/structured-data'
import { contentFor } from '@/lib/content'
import { serviceFor, servicePath } from '@/lib/content/services'
import { getProjectStories } from '@/lib/data/featured-projects'
import { linkedService } from '@/lib/journal/model'
import { liveArticles } from '@/lib/journal/live'
import { localPath, type Locale } from '@/lib/i18n'
import { serviceGraph } from '@/lib/service-schema'

export default async function ServicePage({ slug, locale }: { slug: string; locale: Locale }) {
  const site = await liveSite()
  const offer = site?.[locale].services.offers.find(o => o.slug === slug) ?? serviceFor(slug, locale)
  if (!offer) notFound()
  const th = locale === 'th'
  const parent = { path: '/services', name: th ? 'บริการ' : 'Services' }
  const contact = localPath(locale, '/contact') + '?subject=' + encodeURIComponent((th ? 'สนใจ' : 'Enquiry · ') + offer.title)
  const example = getProjectStories(locale, site).find(project => offer.exampleHref === '/projects/' + project.slug)
  const shot = example && 'screenshot' in example ? example.screenshot : undefined
  const articles = await liveArticles(locale)
  const guides = articles.filter(article => linkedService(article, offer))
  const others = (site?.[locale].services ?? contentFor(locale).services).offers.filter(item => item.slug !== offer.slug)

  return <article className="container-premium pb-20 pt-8 sm:pt-14">
    <BreadcrumbStructuredData locale={locale} name={offer.title} path={'/services/' + slug} parent={parent} />
    <JsonLd data={serviceGraph(offer, locale)} />
    <Link href={localPath(locale, parent.path)} className="ed-link inline-flex min-h-11 items-center gap-2 text-sm">
      <ArrowLeft size={16} aria-hidden />{th ? 'บริการทั้งหมด' : 'All services'}
    </Link>
    <div className="mt-6 grid items-center gap-10 border-t border-foreground py-10 lg:grid-cols-[1fr_0.95fr] lg:gap-14 lg:py-16">
      <header className="min-w-0">
        <p className="code-comment font-mono text-sm text-accent">{th ? 'บริการพัฒนาเว็บ' : 'Web development'}</p>
        <h1 className="my-5 max-w-3xl text-balance text-[clamp(2.1rem,4.55vw,4rem)] leading-[1.09] tracking-tight">{offer.heading}</h1>
        <p id="answer" className="max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">{offer.summary}</p>
        {offer.startingPrice && <p className="mt-5 text-sm"><span className="mono-tag mr-2">{th ? 'ราคาเริ่มต้น' : 'Starting price'}</span><span className="font-medium">{offer.startingPrice}</span></p>}
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <Link href={contact} className="primary-link">{th ? 'ขอประเมินงาน' : 'Request a quote'} <ArrowUpRight size={16} aria-hidden /></Link>
          <a href="#brief" className="ed-link inline-flex min-h-11 items-center">{th ? 'ข้อมูลที่ควรเตรียม' : 'What to prepare'} ↓</a>
        </div>
      </header>
      <div className="min-w-0">
        {example && <ProjectPreview eager slug={example.slug} src={example.image} title={example.title}
          locale={locale} alt={shot?.alt ?? example.description} width={shot?.width} height={shot?.height} />}
        <p className="mt-5 text-sm leading-relaxed">
          <span className="mono-tag mr-2">{th ? 'ตัวอย่างงาน' : 'Case study'}</span>
          <Link className="ed-link" href={localPath(locale, offer.exampleHref)}>{offer.exampleName} <ArrowUpRight className="inline" size={15} aria-hidden /></Link>
        </p>
      </div>
    </div>

    <section className="grid gap-6 border-t border-[hsl(var(--rule))] py-12 md:grid-cols-[1fr_2fr] md:gap-12" aria-labelledby="scope">
      <h2 id="scope" className="text-balance text-3xl font-medium tracking-tight">{th ? 'งานนี้เหมาะกับใคร?' : 'Who is it for?'}</h2>
      <div className="max-w-2xl leading-relaxed">
        <p>{offer.suitableFor}</p>
        <h3 className="mb-2 mt-7 text-xl font-medium">{th ? 'สิ่งที่จะได้รับ' : 'What you receive'}</h3>
        <p>{offer.deliverable}</p>
        <ul className="mt-4 space-y-2 text-muted-foreground">{offer.features.map(item =>
          <li className="flex gap-3" key={item}><Check className="mt-1 shrink-0 text-accent" aria-hidden size={17} />{item}</li>)}</ul>
      </div>
    </section>

    <section aria-labelledby="questions" className="grid gap-6 border-t border-foreground py-12 md:grid-cols-[1fr_2fr] md:gap-12">
      <h2 id="questions" className="text-balance text-3xl font-medium tracking-tight">{th ? 'คำถามก่อนเริ่มงาน' : 'Before you start'}</h2>
      <div className="max-w-2xl">{offer.questions.map(({ question, answer }, i) =>
        <section className="scroll-mt-24 border-b border-[hsl(var(--rule))] py-7 first:pt-0 last:border-0 last:pb-0" key={question} id={'question-' + (i + 1)}>
          <h3 className="text-xl font-medium leading-snug">
            <a className="group flex items-start justify-between gap-4 hover:text-accent" href={'#question-' + (i + 1)}>
              {question}<Link2 size={17} className="mt-1.5 shrink-0 text-muted-foreground group-hover:text-accent" aria-hidden />
            </a>
          </h3>
          <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">{answer}</p>
        </section>)}</div>
    </section>

    <section aria-labelledby="brief" className="grid gap-6 border-t border-foreground py-12 md:grid-cols-[1fr_2fr] md:gap-12">
      <h2 id="brief" className="scroll-mt-24 text-balance text-3xl font-medium tracking-tight">{th ? 'เตรียมข้อมูลเพื่อขอราคา' : 'Prepare a project brief'}</h2>
      <div className="max-w-2xl">
        <ol className="space-y-4">{offer.brief.map((line, i) => <li key={line} className="flex gap-4">
          <span aria-hidden className="mt-1 font-mono text-sm text-accent">{String(i + 1).padStart(2, '0')}</span>{line}
        </li>)}</ol>
        <p className="mt-6 leading-relaxed text-muted-foreground">{th
          ? 'แจ้งช่วงงบประมาณและวันที่อยากเริ่มใช้งานด้วย ผมจะใช้ข้อมูลนี้ประเมินขอบเขตงาน ราคา และกำหนดส่งให้คุณพิจารณา'
          : 'Include your budget range and preferred launch date. I use these details to propose a scope, cost and delivery timeline.'}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <Link className="primary-link" href={contact}>{th ? 'ส่งรายละเอียดงาน' : 'Send a brief'} <ArrowUpRight size={16} aria-hidden /></Link>
          <Link className="ed-link inline-flex min-h-11 items-center" href={localPath(locale, '/booking')}>{th ? 'นัดคุย' : 'Book a call'}</Link>
        </div>
      </div>
    </section>
    {guides.length > 0 && <nav aria-labelledby="guides" className="grid gap-6 border-t border-[hsl(var(--rule))] py-10 md:grid-cols-[1fr_2fr] md:gap-12">
      <h2 id="guides" className="text-2xl font-medium">{th ? 'อ่านประกอบการตัดสินใจ' : 'Related guides'}</h2>
      <ul>{guides.map(post => <li key={post.slug}>
        <Link className="ed-link inline-flex min-h-11 items-center gap-2 py-2" prefetch={false} href={localPath(locale, '/journal/' + post.slug)}>
          {post.title}<ArrowUpRight aria-hidden className="shrink-0" size={16} />
        </Link>
      </li>)}</ul>
    </nav>}
    {others.length > 0 && <nav aria-label={th ? 'บริการอื่น' : 'Other services'} className="flex flex-wrap items-center gap-x-7 gap-y-2 border-t border-[hsl(var(--rule))] pt-6">
      <span className="section-label">{th ? 'บริการอื่น' : 'Other services'}</span>
      {others.map(other => <Link key={other.slug} className="ed-link inline-flex min-h-11 items-center gap-2" href={servicePath(other, locale)}>
        {other.title} <ArrowRight size={15} aria-hidden />
      </Link>)}
    </nav>}
  </article>
}
