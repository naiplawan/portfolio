import type { Site } from '@/lib/studio/control'
import Link from 'next/link'
import { ArrowDown, ArrowUpRight, Download } from 'lucide-react'
import { LabExplorer } from '@/components/lab/LabExplorer'
import { FIRST_NAME, RESUME_PATH } from '@/lib/constants'
import { contentFor } from '@/lib/content'
import { localPath, type LocalizedProps } from '@/lib/i18n'

export default function DeveloperHero({ locale, site }: LocalizedProps & { site?: Site }) {
  const { headline, lead, detail } = (site?.[locale].home ?? contentFor(locale).home)
  const th = locale === 'th'

  return (
    <section className="container-premium">
      <div className="intro-grid">
        <p className="intro-prompt font-mono text-muted-foreground">
          <span className="text-accent">~/{FIRST_NAME.toLowerCase()}</span> $ whoami
          <span className="pixel-cursor" aria-hidden="true" />
        </p>

        <h1 className="intro-heading">
          {headline.map(({ word, accent }, i) => (
            <span key={i}>
              {i > 0 && (th ? <wbr /> : ' ')}
              <span
                className={`inline-block max-w-full animate-pixel-in ${accent ? 'text-accent' : ''}`}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                {word}
                {!th && i === headline.length - 1 && <span className="text-foreground">.</span>}
              </span>
            </span>
          ))}
        </h1>

        <p className="intro-copy text-pretty text-muted-foreground">
          {lead.replaceAll('{{firstName}}', () => FIRST_NAME)}
        </p>

        <div className="intro-links">
          <Link href="#projects" className="primary-link">
            {th ? 'ดูผลงาน' : 'View work'} <ArrowDown aria-hidden />
          </Link>
          <Link href={localPath(locale, '/contact')} className="ed-link">
            {th ? 'ติดต่อผม' : 'Get in touch'} <ArrowUpRight aria-hidden />
          </Link>
          <a href={RESUME_PATH} download className="ed-link">
            {th ? 'เรซูเม่' : 'Résumé'}
            <span className="sr-only">{th ? ' ดาวน์โหลด PDF ภาษาอังกฤษ' : ' download PDF'}</span>
            <Download aria-hidden />
          </a>
        </div>

        <p className="intro-status font-mono text-muted-foreground">
          <span aria-hidden />{detail}
        </p>
        <LabExplorer locale={locale} />
      </div>
    </section>
  )
}
