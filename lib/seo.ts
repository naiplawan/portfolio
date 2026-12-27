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

/** Page-level `openGraph` replaces the layout's, so each page names the shared card image. */
export const OG_IMAGE = '/opengraph-image';

export const SAME_AS = [SOCIAL_LINKS.github, SOCIAL_LINKS.linkedin, SOCIAL_LINKS.facebook];

interface PageMetadataInput {
  title: string;
  description: string;
  /** Path from the site root, e.g. `/about` */
  path: string;
}

export function alternates(path: string, locale: Locale) {
  return {
    canonical: localPath(locale, path),
    types: { 'application/rss+xml': localPath(locale, '/journal/feed.xml') },
    languages: { en: path, th: localPath('th', path), 'x-default': path },
  };
}

export function pageMetadata({ title, description, path }: PageMetadataInput, locale: Locale = 'en'): Metadata {
  const fullTitle = path === '/' ? title : `${title} | ${PROFESSIONAL_INFO.name}`;
  return {
    title: { absolute: fullTitle },
    description,
    alternates: alternates(path, locale),
    openGraph: {
      title: fullTitle, description, url: localPath(locale, path),
      type: path === '/' ? 'profile' : 'website',
      locale: locale === 'th' ? 'th_TH' : 'en_US',
      images: [OG_IMAGE],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [OG_IMAGE] },
  };
}

export function homeMetadata(locale: Locale): Metadata {
  const { homeTitle, personSummary } = contentFor(locale).seo;
  return pageMetadata({ title: homeTitle, description: personSummary, path: '/' }, locale);
}

export function pageSeo(path: SeoPagePath, locale: Locale = 'en'): Metadata {
  const page = contentFor(locale).seo.pages.find((entry) => entry.path === path);
  if (!page) throw new Error(`Missing SEO entry for ${path} (${locale})`);
  return pageMetadata(page, locale);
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
        url: SITE_URL,
        image: `${SITE_URL}/opengraph-image`,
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
        knowsAbout: KNOWS_ABOUT,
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
    manifest: '/manifest.json',
    metadataBase: new URL(SITE_URL),
    title: {
      default: SEO.defaultTitle,
      template: `%s | ${PROFESSIONAL_INFO.name}`
    },
    description: SEO.defaultDescription,
    keywords: SEO.keywords,
    authors: [{ name: PROFESSIONAL_INFO.name, url: SITE_URL }],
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
      creator: '@rachaphol'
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
    verification: {
      google: process.env.GOOGLE_VERIFICATION_CODE || undefined,
      other: process.env.BING_VERIFICATION_CODE ? { 'msvalidate.01': process.env.BING_VERIFICATION_CODE } : undefined,
    },
    icons: {
      icon: [
        { url: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
      shortcut: '/icons/icon.svg',
    },
  }
}
