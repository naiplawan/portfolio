import { mainCard } from './share-images';
import { pageTitle } from './page-title';
import type { Metadata } from 'next';
import { FIRST_NAME, PROFESSIONAL_INFO, SITE_URL, SOCIAL_LINKS } from './constants';
import { localPath, type Locale } from './i18n';
import { SEO, TIMELINE, contentFor } from './content';
import type { SeoPagePath } from './content/schemas';

/** Stable JSON-LD node ids so every page describes the same entities. */
export const SCHEMA_IDS = {
  person: `${SITE_URL}/#person`,
  website: `${SITE_URL}/#website`,
  employer: `${SITE_URL}/#employer`,
} as const;

/** One-sentence, citable summary reused by meta descriptions, JSON-LD and llms.txt. */
export const PERSON_SUMMARY = SEO.personSummary;

export const KNOWS_ABOUT = SEO.knowsAbout;

export const SAME_AS = [SOCIAL_LINKS.github, SOCIAL_LINKS.linkedin, SOCIAL_LINKS.facebook];

interface PageMetadataInput {
  title: string;
  description: string;
  /** Path from the site root, e.g. `/about` */
  path: string;
  image: { url: string; alt: string };
}

export function alternates(path: string, locale: Locale) {
  return {
    canonical: localPath(locale, path),
    types: { 'application/rss+xml': localPath(locale, '/journal/feed.xml') },
    languages: { en: path, th: localPath('th', path), 'x-default': path },
  };
}

export function pageMetadata({ title, description, path, image }: PageMetadataInput, locale: Locale = 'en'): Metadata {
  // Only include image metadata here. The card's internal art and copy are not OG fields.
  const images = [{ url: image.url, width: 1200, height: 630, alt: image.alt }];
  const fullTitle = path === '/' ? title : pageTitle(title);
  return {
    title: { absolute: fullTitle },
    description,
    alternates: alternates(path, locale),
    openGraph: {
      title: fullTitle, description, url: localPath(locale, path),
      type: path === '/' || path === '/about' ? 'profile' : 'website',
      siteName: PROFESSIONAL_INFO.name,
      alternateLocale: locale === 'th' ? 'en_US' : 'th_TH',
      locale: locale === 'th' ? 'th_TH' : 'en_US',
      images: [{ ...images[0], type: 'image/png' }],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images },
  };
}

// Verification values are public by design. Preserve any values already installed by the host.
function verificationTags(proofs?: { google: string; bing: string } | null): Metadata['verification'] {
  const unique = (...values: (string | undefined)[]) => [...new Set(values.filter((v): v is string => !!v))]
  const google = unique(process.env.GOOGLE_VERIFICATION_CODE, proofs?.google)
  const bing = unique(process.env.BING_VERIFICATION_CODE, proofs?.bing)
  return {
    google: google.length ? google : undefined,
    other: bing.length ? { 'msvalidate.01': bing } : undefined,
  }
}

export function homeMetadata(locale: Locale, proofs?: { google: string; bing: string } | null): Metadata {
  const { homeTitle, defaultDescription } = contentFor(locale).seo;
  return {
    ...pageMetadata({ title: homeTitle, description: defaultDescription, path: '/', image: mainCard('/', locale) }, locale),
    verification: verificationTags(proofs),
  };
}

export function pageSeo(path: SeoPagePath, locale: Locale = 'en'): Metadata {
  const page = contentFor(locale).seo.pages.find((entry) => entry.path === path);
  if (!page) throw new Error(`Missing SEO entry for ${path} (${locale})`);
  return pageMetadata({ ...page, image: mainCard(path, locale) }, locale);
}

/** Person + WebSite graph, rendered once in the root layout. */
export function siteGraph(locale: Locale = 'en') {
  const { personSummary } = contentFor(locale).seo;
  const education = TIMELINE.items.filter(({ type }) => type === 'education');
  const degree = education.find(({ title }) => /\bdegree\b/i.test(title));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': SCHEMA_IDS.person,
        name: PROFESSIONAL_INFO.name,
        url: SITE_URL + localPath(locale, '/about'),
        mainEntityOfPage: [SITE_URL + '/about', SITE_URL + '/th/about'],
        jobTitle: PROFESSIONAL_INFO.title,
        description: personSummary,
        email: `mailto:${SOCIAL_LINKS.email}`,
        address: PROFESSIONAL_INFO.location,
        worksFor: { '@id': SCHEMA_IDS.employer },
        alumniOf: education.map(({ organization }) => ({
          '@type': organization === degree?.organization ? 'CollegeOrUniversity' : 'EducationalOrganization',
          name: organization,
          ...(organization === 'Mahidol University' && { sameAs: 'https://mahidol.ac.th' }),
        })),
        ...(degree && {
          hasCredential: {
            '@type': 'EducationalOccupationalCredential',
            credentialCategory: 'degree',
            name: degree.title,
            recognizedBy: { '@type': 'CollegeOrUniversity', name: degree.organization },
          },
        }),
        knowsAbout: contentFor(locale).seo.knowsAbout,
        sameAs: SAME_AS,
      },
      {
        '@type': 'Organization',
        '@id': SCHEMA_IDS.employer,
        name: PROFESSIONAL_INFO.company,
      },
      {
        '@type': 'WebSite',
        '@id': SCHEMA_IDS.website,
        url: SITE_URL,
        name: `${PROFESSIONAL_INFO.name} — Portfolio`,
        description: personSummary,
        inLanguage: ['en', 'th'],
        author: { '@id': SCHEMA_IDS.person },
        publisher: { '@id': SCHEMA_IDS.person },
      },
    ],
  };
}

export function rootMetadata(locale: Locale): Metadata {
  const { seo: SEO } = contentFor(locale)
  return {
    manifest: localPath(locale, '/manifest.json'),
    metadataBase: new URL(SITE_URL),
    title: {
      default: SEO.defaultTitle,
      template: `%s | ${PROFESSIONAL_INFO.name}`
    },
    description: SEO.defaultDescription,
    keywords: SEO.keywords,
    authors: [{ name: PROFESSIONAL_INFO.name, url: SITE_URL + localPath(locale, '/about') }],
    creator: PROFESSIONAL_INFO.name,
    publisher: PROFESSIONAL_INFO.name,
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    openGraph: {
      type: 'website',
      locale: locale === 'th' ? 'th_TH' : 'en_US',
      url: locale === 'th' ? '/th' : '/',
      title: SEO.defaultTitle,
      description: SEO.defaultDescription,
      siteName: `${FIRST_NAME} Portfolio`,
    },
    twitter: {
      card: 'summary_large_image',
      title: SEO.defaultTitle,
      description: SEO.socialDescription,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    verification: verificationTags(),
    icons: {
      icon: [
        { url: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
      shortcut: '/icons/icon.svg',
    },
  }
}
