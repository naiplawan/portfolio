// Raw JSON on purpose: client components (NavBar, contact form) import these
// constants, and zod should not ship to the browser. `lib/content` validates the
// same file on the server at build time and in the content tests.
import SITE from '@/content/site.json' with { type: 'json' };

// Social Media Links (edited in Keystatic: Site & contact)
export const SOCIAL_LINKS = {
  github: SITE.github,
  linkedin: SITE.linkedin,
  facebook: SITE.facebook,
  email: SITE.email,
  x: SITE.x ?? '',
  instagram: SITE.instagram ?? '',
  threads: SITE.threads ?? '',
  /** Empty until a LINE add-friend link is set in Site & contact. */
  line: SITE.line ?? '',
} as const;

// Professional Information (edited in Keystatic: Site & contact)
export const PROFESSIONAL_INFO = {
  name: SITE.name,
  title: SITE.jobTitle,
  company: SITE.company,
  location: SITE.location,
} as const;

export const PHONE = {
  label: SITE.phone,
  href: `tel:${SITE.phone.replace(/\s/g, '')}`,
} as const;

export const FIRST_NAME = SITE.name.trim().split(/\s+/)[0];

// Site URLs
export const PRODUCTION_URL = 'https://rachaphol.vercel.app';
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || PRODUCTION_URL).replace(/\/+$/, '');

// Resume Path
export const RESUME_PATH = '/Rachaphol_Resume.pdf';
