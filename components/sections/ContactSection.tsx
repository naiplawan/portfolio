import type { Contact } from '@/lib/studio/control'
import { localPath, type LocalizedProps } from '@/lib/i18n'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { PHONE, SOCIAL_LINKS } from '@/lib/constants'

const profileName = (href: string) => {
  const url = new URL(href)
  return url.pathname.split('/').filter(Boolean).at(-1) ?? url.hostname
}

export default function ContactSection({ index, locale, contact }: LocalizedProps & { index?: string; contact?: Contact }) {
  const channels = [
    { label: 'Phone', value: contact?.phone ?? PHONE.label, href: contact ? 'tel:' + contact.phone.replaceAll(' ', '') : PHONE.href, external: false },
    { label: 'GitHub', value: profileName(SOCIAL_LINKS.github), href: SOCIAL_LINKS.github, external: true },
    { label: 'LinkedIn', value: profileName((contact?.linkedin ?? SOCIAL_LINKS.linkedin)), href: (contact?.linkedin ?? SOCIAL_LINKS.linkedin), external: true },
    { label: 'Facebook', value: profileName((contact?.facebook ?? SOCIAL_LINKS.facebook)), href: (contact?.facebook ?? SOCIAL_LINKS.facebook), external: true },
  ]
  for (const [label, href] of [['X', SOCIAL_LINKS.x], ['Instagram', SOCIAL_LINKS.instagram], ['Threads', SOCIAL_LINKS.threads]] as const) {
    if (href) channels.push({ label, value: profileName(href), href, external: true })
  }
  // Hidden until a LINE add-friend link is set in Site & contact.
  if (SOCIAL_LINKS.line) channels.push({ label: 'LINE', value: locale === 'th' ? 'เพิ่มเพื่อน' : 'Add friend', href: SOCIAL_LINKS.line, external: true })
  const th = locale === 'th'
  return (
    <section id="contact" data-walk="mail" className="section-padding bg-foreground text-background">
      <div className="container-premium">
        <div className="mb-10 flex items-baseline gap-4 border-t border-background pt-3">
          {index && <span className="pixel-label text-background">[{index}]</span>}
          <span className="font-mono text-xs text-background/70">
            <span className="text-[hsl(var(--accent))]">// </span>{th ? 'ติดต่อ' : 'contact'}
          </span>
        </div>

        <h2 className="max-w-4xl text-balance font-display text-[clamp(2.5rem,7vw,5rem)] leading-[1] tracking-tight">
          {th ? 'มีโปรเจกต์หรือตำแหน่งงานที่อยากคุยกันไหมครับ?' : 'Have a project or a role in mind?'}
        </h2>

        <a
          href={`mailto:${(contact?.email ?? SOCIAL_LINKS.email)}`}
          className="mt-10 inline-block break-all font-mono text-[clamp(1.25rem,4vw,2.5rem)] underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-[hsl(var(--accent))]"
        >
          {(contact?.email ?? SOCIAL_LINKS.email)}
        </a>

        <div className="mt-14 grid gap-10 border-t border-background/20 pt-8 md:grid-cols-[1fr_auto] md:items-end">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4 lg:gap-8">
            {channels.map(({ label, value, href, external }) => (
              <div key={label}>
                <dt className="font-mono text-xs uppercase tracking-widest text-background/60">{th && label === 'Phone' ? 'โทรศัพท์' : label}</dt>
                <dd className="mt-1 break-words">
                  <a
                    href={href}
                    {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
                    className="underline decoration-background/30 decoration-1 underline-offset-4 transition-colors hover:decoration-background"
                  >
                    {value}
                  </a>
                </dd>
              </div>
            ))}
          </dl>

          <Link
            href={localPath(locale, '/contact')}
            className="inline-flex h-11 items-center gap-2 self-start rounded-lg bg-background px-5 text-sm text-foreground transition-opacity hover:opacity-85"
          >
            {th ? 'ส่งข้อความ' : 'Send a message'}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}
