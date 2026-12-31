import { FIRST_NAME } from '@/lib/constants'
import type { Locale } from '@/lib/i18n'
import type { Site } from '@/lib/studio/control'
import { privateImage } from '@/lib/studio/client'
import type { Section } from './SiteEditor'

type Props = {
  site: Site
  section: Section
  locale: Locale
  mobile: boolean
  select: (path: string) => void
}

// Only render text and local images. Draft links and forms are never live inside Studio.
export function SitePreview({ site, section, locale, mobile, select }: Props) {
  const { home, about, booking, services, faq } = site[locale]
  const th = locale === 'th'
  const field = (path: string, text: string, style = '') => (
    <button className={style} type="button" key={path} data-preview={path} onClick={() => select(path)}>
      {text || (th ? 'เพิ่มข้อความ' : 'Add text')}
    </button>
  )
  const pairs = (path: string, rows: { title: string; description: string }[]) =>
    rows.map((row, i) => (
      <div className="canvas-item" key={i}>
        {field(path + '.' + i + '.title', row.title, 'canvas-title')}
        {field(path + '.' + i + '.description', row.description)}
      </div>
    ))
  return (
    <section className={'canvas' + (mobile ? ' is-mobile' : '')} aria-label="ตัวอย่างเนื้อหา" lang={locale}>
      <div className="canvas-top">
        <b>{FIRST_NAME}</b>
        <span>{th ? 'ผลงาน　เกี่ยวกับฉัน　ติดต่อ' : 'Projects　About　Contact'}</span>
      </div>
      {section === 'home' && (
        <>
          <div className="canvas-intro">
            <div>
              <small>~/{FIRST_NAME.toLowerCase()} $ whoami</small>
              <div className="canvas-heading">
                {home.headline.map((part, i) =>
                  field('home.headline.' + i + '.word', part.word, part.accent ? 'ink' : ''),
                )}
              </div>
              {field('home.lead', home.lead.replaceAll('{{firstName}}', FIRST_NAME))}
              <div className="canvas-cta">{th ? 'ดูผลงาน ↓' : 'View work ↓'}</div>
              {field('home.detail', home.detail, 'canvas-small')}
            </div>
            <div className="canvas-lab" />
          </div>
          <div className="canvas-cards">
            {home.capabilities.map((c, i) => (
              <div key={i} className="canvas-item">
                {field('home.capabilities.' + i + '.name', c.name, 'canvas-title')}
                {field('home.capabilities.' + i + '.tools', c.tools, 'canvas-small')}
                {field('home.capabilities.' + i + '.evidence', c.evidence)}
                {field('home.capabilities.' + i + '.link', c.link, 'ink')}
              </div>
            ))}
          </div>
          {home.aboutParagraphs.map((p, i) => field('home.aboutParagraphs.' + i, p))}
          {home.config.map((c, i) => (
            <div className="canvas-item" key={i}>
              {field('home.config.' + i + '.key', c.key, 'ink')}
              {field('home.config.' + i + '.value', c.value)}
            </div>
          ))}
        </>
      )}
      {section === 'about' && (
        <>
          {about.paragraphs.map((p, i) => field('about.paragraphs.' + i, p, i === 0 ? 'canvas-title' : ''))}
          <div className="canvas-cards">{pairs('about.capabilities', about.capabilities)}</div>
        </>
      )}
      {section === 'services' && (
        <>
          {services.offers.map((offer, i) => {
            const key = 'services.offers.' + i
            return (
              <div className="canvas-item" key={offer.slug}>
                {field(key + '.title', offer.title, 'ink')}
                {field(key + '.heading', offer.heading, 'canvas-title')}
                {field(key + '.summary', offer.summary)}
                {field(key + '.suitableFor', offer.suitableFor)}
                {field(key + '.deliverable', offer.deliverable)}
                {offer.features.map((text, j) => field(key + '.features.' + j, text))}
                {offer.questions.map((q, j) => (
                  <div key={j}>
                    {field(key + '.questions.' + j + '.question', q.question, 'ink')}
                    {field(key + '.questions.' + j + '.answer', q.answer)}
                  </div>
                ))}
              </div>
            )
          })}
          {pairs('services.process', services.process)}
        </>
      )}
      {section === 'faq' &&
        faq.map((q, i) => (
          <div className="canvas-item" key={i}>
            {field('faq.' + i + '.question', q.question, 'canvas-title')}
            {field('faq.' + i + '.answer', q.answer)}
          </div>
        ))}
      {section === 'booking' && (
        <>
          {booking.timeSlots.map((slot, i) => (
            <div key={i} className="canvas-item">
              {field('booking.timeSlots.' + i + '.time', slot.time, 'ink')}
              {field('booking.timeSlots.' + i + '.type', slot.type, 'canvas-title')}
              {field('booking.timeSlots.' + i + '.description', slot.description)}
            </div>
          ))}
          {pairs('booking.topics', booking.topics)}
          {pairs('booking.preparation', booking.preparation)}
        </>
      )}
      {section === 'projects' &&
        site.projects.map((project, i) => {
          const key = 'projects.' + i
          const base = key + (th ? '.th' : '')
          const copy = th ? project.th : project
          return (
            <div key={project.slug} className="canvas-item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={project.photo ? privateImage(project.photo) : project.image} alt="" />
              {field(key + '.title', project.title, 'ink')}
              {field(base + '.headline', copy.headline, 'canvas-title')}
              {field(base + '.description', copy.description)}
              {field(base + '.problemStatement', copy.problemStatement)}
              {field(base + '.solution', copy.solution)}
            </div>
          )
        })}
      {section === 'timeline' &&
        site.timeline.items.map((item, i) => {
          const key = 'timeline.items.' + i
          const base = key + (th ? '.th' : '')
          const copy = th ? item.th : item
          return (
            <div key={item.id} className="canvas-item">
              {field(key + '.organization', item.organization, 'ink')}
              {field(base + '.title', copy.title, 'canvas-title')}
              {field(base + '.description', copy.description)}
              {copy.highlights.map((text, j) => field(base + '.highlights.' + j, text))}
            </div>
          )
        })}
      {section === 'contact' &&
        Object.entries(site.contact).map(([name, text]) =>
          field('contact.' + name, text, name === 'email' ? 'canvas-title' : ''),
        )}
    </section>
  )
}
