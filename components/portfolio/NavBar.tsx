'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { IntentLink } from '@/components/ui/intent-link';
import { usePathname } from 'next/navigation';
import { useHydrated } from '@/components/ui/use-hydrated';
import { DarkModeToggle } from '@/components/ui/dark-mode-toggle';
import { localPath, languageSwitch, navigationPath, type Locale } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import { SectionGuide } from '@/components/motion/SectionGuide'
import { FIRST_NAME, PROFESSIONAL_INFO, SOCIAL_LINKS } from '@/lib/constants';

const navigation = [
  { en: 'Work', th: 'ผลงาน', href: '/projects' },
  { en: 'About', th: 'เกี่ยวกับผม', href: '/about' },
  { en: 'Services', th: 'บริการ', href: '/services' },
  { en: 'Blog', th: 'บทความ', href: '/journal' },
  { en: 'Contact', th: 'ติดต่อ', href: '/contact' },
];

function NavBar({ locale = 'en', email = SOCIAL_LINKS.email }: { locale?: Locale; email?: string }) {
  const pathname = navigationPath(usePathname());
  const nextLanguage = languageSwitch(pathname);
  const th = locale === 'th';
  const navItems = navigation.map(item => ({ label: item[locale], href: localPath(locale, item.href) }));
  const hydrated = useHydrated();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const desktopLinksRef = useRef<HTMLUListElement>(null);
  const wasOpenRef = useRef(false);

  const handleMenuKeys = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (e.key !== 'Tab' || !menuRef.current) return;

    const focusable = menuRef.current.querySelectorAll<HTMLElement>('button, [href]');
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }, []);

  // Focus trap, scroll lock and inert page while the mobile menu is open
  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        const target = window.matchMedia('(min-width: 768px)').matches
          ? desktopLinksRef.current?.querySelector<HTMLElement>('[aria-current="page"]')
            ?? desktopLinksRef.current?.querySelector<HTMLElement>('a')
          : menuButtonRef.current;
        target?.focus();
      }
      wasOpenRef.current = false;
      return undefined;
    }
    wasOpenRef.current = true;

    const pageElements = [
      navRef.current,
      document.querySelector('main'),
      document.querySelector('footer'),
    ].filter(Boolean) as HTMLElement[];
    const previousBodyOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';
    pageElements.forEach((element) => element.setAttribute('inert', ''));
    document.addEventListener('keydown', handleMenuKeys);
    const closeOnHistory = () => setIsOpen(false);
    window.addEventListener('popstate', closeOnHistory);
    const desktop = window.matchMedia('(min-width: 768px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setIsOpen(false);
    };
    desktop.addEventListener('change', closeOnDesktop);
    const timer = window.setTimeout(() => {
      menuRef.current?.querySelector<HTMLElement>('button, [href]')?.focus();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleMenuKeys);
      window.removeEventListener('popstate', closeOnHistory);
      desktop.removeEventListener('change', closeOnDesktop);
      document.body.style.overflow = previousBodyOverflow;
      pageElements.forEach((element) => element.removeAttribute('inert'));
    };
  }, [isOpen, handleMenuKeys]);

  const isActiveRoute = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <nav
        ref={navRef}
        className="fixed inset-x-0 top-0 z-50 border-b border-[hsl(var(--rule))] bg-background/90 backdrop-blur-sm"
        aria-label={th ? 'เมนูหลัก' : 'Main navigation'}
      >
        <div className="container-premium flex h-14 items-center justify-between">
          <IntentLink
            href={localPath(locale, '/')}
            aria-label={PROFESSIONAL_INFO.name}
            className="brand min-w-0 truncate font-mono text-xs font-medium tracking-tight text-foreground min-[375px]:text-sm"
            onClick={() => setIsOpen(false)}
          >
            <span className="text-[hsl(var(--accent))]" aria-hidden="true">~/</span>
            {FIRST_NAME}<span className="surname">{PROFESSIONAL_INFO.name.slice(FIRST_NAME.length)}</span>
          </IntentLink>
          {pathname === localPath(locale, '/') && <SectionGuide locale={locale} />}

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <ul ref={desktopLinksRef} className="hidden items-center gap-4 md:flex lg:gap-6">
              {navItems.map((item) => (
                <li key={item.href}>
                  <IntentLink
                    href={item.href}
                    aria-current={isActiveRoute(item.href) ? 'page' : undefined}
                    className={cn(
                      'text-sm transition-colors',
                      isActiveRoute(item.href)
                        ? 'text-foreground underline decoration-1 underline-offset-[6px]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {item.label}
                  </IntentLink>
                </li>
              ))}
            </ul>

            <span className="mx-2 hidden h-4 w-px bg-[hsl(var(--rule))] md:block" aria-hidden="true" />

            <a
              href={nextLanguage.href}
              hrefLang={nextLanguage.locale}
              lang={nextLanguage.locale}
              aria-label={`${nextLanguage.locale.toUpperCase()} · ${nextLanguage.label}`}
              className="inline-flex h-11 min-w-9 items-center justify-center font-mono text-xs font-medium text-accent"
              onClick={(event) => {
                // Preserve deep links and a prefilled enquiry when switching documents.
                event.currentTarget.href = nextLanguage.href + location.search + location.hash;
              }}
            >
              {nextLanguage.locale.toUpperCase()}
            </a>
            <DarkModeToggle locale={locale} />

            {hydrated ? (
              <button
                type="button"
                ref={menuButtonRef}
                className="inline-flex h-11 items-center px-1 font-mono text-xs uppercase tracking-widest md:hidden"
                onClick={() => setIsOpen((open) => !open)}
                aria-expanded={isOpen}
                aria-controls={isOpen ? 'mobile-menu' : undefined}
              >
                {th ? 'เมนู' : 'Menu'}
              </button>
            ) : (
              <details className="relative md:hidden">
                <summary className="flex h-9 cursor-pointer items-center px-1 font-mono text-xs uppercase tracking-widest">{th ? 'เมนู' : 'Menu'}</summary>
                <ul className="absolute right-0 top-full min-w-40 border bg-background p-2">
                  {navItems.map(({ href, label }) => (
                    <li key={href}>
                      <IntentLink href={href} className="block p-3" aria-current={isActiveRoute(href) ? 'page' : undefined}>
                        {label}
                      </IntentLink>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </div>
      </nav>

      {isOpen && (
        <div
          ref={menuRef}
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label={th ? 'เมนูเว็บไซต์' : 'Site navigation'}
          className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-background md:hidden"
        >
          <div className="container-premium flex h-14 shrink-0 items-center justify-between border-b border-[hsl(var(--rule))]">
            <span className="pixel-label text-muted-foreground">{th ? 'เมนู' : 'Navigation'}</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="inline-flex h-11 items-center px-2 font-mono text-xs uppercase tracking-widest motion-safe:active:translate-y-px"
            >
              {th ? 'ปิด' : 'Close'}
            </button>
          </div>
          <ul className="container-premium flex-1 pt-6">
            {navItems.map((item, index) => (
              <li key={item.href} className="border-b border-[hsl(var(--rule))]">
                <IntentLink
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  aria-current={isActiveRoute(item.href) ? 'page' : undefined}
                  className="flex items-baseline gap-4 py-5"
                >
                  <span className="pixel-label text-muted-foreground">0{index + 1}</span>
                  <span
                    className={cn(
                      'font-display text-4xl tracking-tight',
                      isActiveRoute(item.href) && 'text-[hsl(var(--accent))]'
                    )}
                  >
                    {item.label}
                  </span>
                </IntentLink>
              </li>
            ))}
          </ul>

          <div className="container-premium flex items-center justify-between py-6 text-sm text-muted-foreground">
            <a href={`mailto:${email}`} className="ed-link">
              {email}
            </a>
            <span>{PROFESSIONAL_INFO.location.split(',')[0]}</span>
          </div>
        </div>
      )}
    </>
  );
}

export default NavBar;
