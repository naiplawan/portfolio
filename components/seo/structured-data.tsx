import { localPath, type Locale } from '@/lib/i18n';
import { PROFESSIONAL_INFO, SITE_URL } from '@/lib/constants';
import { contentFor } from '@/lib/content'
import { SCHEMA_IDS, siteGraph } from '@/lib/seo';
import type { FaqItem } from '@/lib/data/faq-data';
import type { Project } from '@/lib/types/types';

/** Renders JSON-LD; `<` is escaped so text from GitHub can't close the script tag. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

/** Person, employer and WebSite entities; rendered once in the root layout. */
export function SiteStructuredData({ locale = 'en', site }: { locale?: Locale; site?: import('@/lib/studio/control').Site }) {
  return <JsonLd data={siteGraph(locale, site)} />;
}

/** Marks the home page as the profile page about the site's Person entity. */
export function ProfilePageStructuredData({ locale = 'en' }: { locale?: Locale }) {
  const url = SITE_URL + localPath(locale, '/');
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        '@id': `${url}#profile`,
        url,
        inLanguage: locale,
        mainEntity: { '@type': 'Person', '@id': SCHEMA_IDS.person, name: PROFESSIONAL_INFO.name },
        isPartOf: { '@id': SCHEMA_IDS.website },
      }}
    />
  );
}

export function PageStructuredData({ locale, path }: { locale: Locale; path: '/contact' | '/booking' | '/about' | '/projects' }) {
  const url = SITE_URL + localPath(locale, path)
  const types = { '/contact': 'ContactPage', '/booking': 'WebPage', '/about': 'ProfilePage', '/projects': 'CollectionPage' }
  const page = contentFor(locale).seo.pages.find(p => p.path === path)!
  const person = { '@id': SCHEMA_IDS.person, '@type': 'Person', name: PROFESSIONAL_INFO.name }
  return <JsonLd data={{
    '@context': 'https://schema.org', '@type': types[path], '@id': url + '#page',
    url, name: page.title, description: page.description, inLanguage: locale,
    isPartOf: { '@id': SCHEMA_IDS.website }, author: { '@id': SCHEMA_IDS.person },
    mainEntity: path === '/projects' ? { '@id': url + '#projects' } : path === '/booking' ? undefined : person,
    ...(path === '/booking' && {
      about: {
        '@type': 'Service', name: page.title, description: page.description,
        provider: { '@id': SCHEMA_IDS.person }, url,
      },
    }),
  }} />
}

export function FaqStructuredData({ items, locale = 'en' }: { items: readonly FaqItem[]; locale?: Locale }) {
  const url = SITE_URL + localPath(locale, '/')
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage', '@id': url + '#faq', url: url + '#faq',
        isPartOf: { '@id': url + '#profile' }, inLanguage: locale,
        mainEntity: items.map(({ question, answer }, index) => ({
          '@type': 'Question', url: url + '#faq-' + (index + 1),
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      }}
    />
  );
}

/** The project list as an ItemList of source-code works by the site's Person. */
export function ProjectsStructuredData({ projects, locale = 'en' }: { projects: readonly Project[]; locale?: Locale }) {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'ItemList', '@id': SITE_URL + localPath(locale, '/projects') + '#projects',
        name: locale === 'th' ? `ผลงานของ ${PROFESSIONAL_INFO.name}` : `Projects by ${PROFESSIONAL_INFO.name}`,
        numberOfItems: projects.length,
        itemListElement: projects.map((project, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'SoftwareSourceCode',
            name: project.title,
            description: project.description,
            codeRepository: project.githubUrl,
            ...(project.liveUrl && { url: project.liveUrl }),
            ...(project.technologies.length > 0 && { keywords: project.technologies }),
            dateCreated: String(project.completedYear),
            author: { '@id': SCHEMA_IDS.person },
          },
        })),
      }}
    />
  );
}

export function BreadcrumbStructuredData({ name, path, locale = 'en', parent }: {
  name: string; path: string; locale?: Locale; parent?: { name: string; path: string }
}) {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { name: locale === 'th' ? 'หน้าแรก' : 'Home', path: '/' },
          ...(parent ? [parent] : []),
          { name, path },
        ].map((entry, index) => ({
          '@type': 'ListItem', position: index + 1, name: entry.name,
          item: SITE_URL + localPath(locale, entry.path),
        })),
      }}
    />
  );
}
