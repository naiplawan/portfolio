import type { Contact } from '@/lib/studio/control'
import type { Locale } from '@/lib/i18n'
import { PROFESSIONAL_INFO, SOCIAL_LINKS } from '@/lib/constants';

function Footer({ locale = 'en', contact }: { locale?: Locale; contact?: Contact }) {
  const links = [
    { label: 'GitHub', href: SOCIAL_LINKS.github, external: true },
    { label: 'LinkedIn', href: (contact?.linkedin ?? SOCIAL_LINKS.linkedin), external: true },
    ...([['X', SOCIAL_LINKS.x], ['Instagram', SOCIAL_LINKS.instagram], ['Threads', SOCIAL_LINKS.threads]] as const)
      .filter(([, href]) => href).map(([label, href]) => ({ label, href, external: true })),
    { label: 'Email', href: `mailto:${(contact?.email ?? SOCIAL_LINKS.email)}`, external: false },
  ];
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[hsl(var(--rule))]">
      <div className="container-premium flex flex-col gap-6 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p>
            &copy; {year} {PROFESSIONAL_INFO.name} · {locale === 'th' ? 'สร้างที่กรุงเทพฯ' : 'Built in Bangkok.'}
          </p>
          <p className="font-mono text-xs">
            <span className="text-[hsl(var(--accent))]">●</span> {locale === 'th' ? 'จากห้องแล็บสู่การพัฒนาเว็บตั้งแต่ปี 2023' : 'uptime since 2023 · formerly in the lab'}
          </p>
        </div>

        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                {...(link.external && { target: '_blank', rel: 'noopener noreferrer' })}
                className="transition-colors hover:text-foreground"
              >
                {locale === 'th' && !link.external ? 'อีเมล' : link.label}
              </a>
            </li>
          ))}
          <li>
            <a href="#main-content" className="transition-colors hover:text-foreground">
              {locale === 'th' ? 'กลับด้านบน' : 'Back to top'} ↑
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}

export default Footer;
