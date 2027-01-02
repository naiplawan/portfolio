import { z } from 'zod'

/**
 * Runtime schemas for the JSON files in `content/`, mirroring the Keystatic
 * schema in `keystatic.config.ts`. Parsing happens at import time, so invalid
 * content fails the build and the test suite rather than rendering broken pages.
 */

/** Routes whose title and description are edited under SEO → Pages. */
export const SEO_PAGE_PATHS = ['/about', '/projects', '/services', '/booking', '/contact', '/journal'] as const
export type SeoPagePath = (typeof SEO_PAGE_PATHS)[number]

const text = z.string().trim().min(1)

export const PHONE_PATTERN = /^\+(?=(?: *\d){7,15}$)\d[\d ]*$/
export const EMAIL_PATTERN = z.regexes.email
export const PROFILE_PATTERN = /^https:\/\/github\.com\/[a-z0-9-]+\/?$/i
export const REPOSITORY_PATTERN = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/i
export const REPOSITORY_NAME_PATTERN = /^[a-z0-9._-]+$/
export const SLUG_PATTERN = /^[a-z0-9-]+$/
export const LINE_PATTERN = /^https:\/\/(?:line\.me|lin\.ee)\//i
export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/
const webUrl = z.url({ protocol: /^https?$/ })

export const siteSchema = z.object({
  name: text,
  jobTitle: text,
  company: text,
  location: text,
  phone: z.string().regex(PHONE_PATTERN),
  email: z.email(),
  github: webUrl.regex(PROFILE_PATTERN),
  linkedin: webUrl,
  facebook: webUrl,
  x: webUrl.optional(),
  instagram: webUrl.optional(),
  threads: webUrl.optional(),
  /** LINE add-friend link. Leave empty to hide the LINE button. */
  line: z.union([webUrl.regex(LINE_PATTERN), z.literal('')]).optional(),
})

export const seoSchema = z.object({
  personSummary: text.max(320),
  homeTitle: text,
  defaultTitle: text,
  defaultDescription: text,
  socialDescription: text,
  keywords: z.array(text),
  knowsAbout: z.array(text).min(1),
  manifestDescription: text,
  pages: z
    .array(z.object({ path: z.enum(SEO_PAGE_PATHS), title: text, description: text.max(200) }))
    .refine((pages) => SEO_PAGE_PATHS.every((path) => pages.filter((page) => page.path === path).length === 1), {
      message: `SEO → Pages needs exactly one entry for each of ${SEO_PAGE_PATHS.join(', ')}`,
    }),
})

export const faqSchema = z.object({
  items: z
    .array(
      z
        .object({ question: text, usePersonSummary: z.boolean(), answer: z.string() })
        .refine((item) => item.usePersonSummary || item.answer.trim().length > 0, {
          message: 'An FAQ answer is required unless it uses the person summary',
        })
    )
    .min(1),
})

export const PROJECT_CATEGORIES = [
  'web', 'fullstack', 'mobile', 'backend', 'ai', 'enterprise', 'wellness', 'gaming', 'tools', 'other',
] as const
export const PROJECT_STATUSES = ['live', 'development', 'archived'] as const

/** Keystatic omits an empty optional URL (or stores `null`); the site treats it as absent. */
const optionalUrl = webUrl
  .nullish()
  .transform((value) => value ?? undefined)

/** Keystatic writes an empty conditional branch with `value: null` or without `value`. */
const emptyValue = z.null().optional()

const caseStudySchema = z.discriminatedUnion('discriminant', [
  z.object({ discriminant: z.literal(false), value: emptyValue }),
  z.object({
    discriminant: z.literal(true),
    value: z.object({
      contribution: text,
      designDecision: text,
      outcome: text,
      screenshotAlt: text,
      screenshotCaption: text,
      th: z.object({
        contribution: text, designDecision: text, outcome: text, screenshotAlt: text, screenshotCaption: text,
      }),
      screenshotWidth: z.number().int().positive(),
      screenshotHeight: z.number().int().positive(),
    }),
  }),
])

/** One file in `content/projects/`; the file name is the slug. */
export const projectSchema = z.object({
  title: text,
  label: text,
  headline: text,
  th: z.object({ label: text, headline: text, description: text, problemStatement: text, solution: text }),
  order: z.number().int(),
  notes: z.string(),
  githubRepoId: z.number().int().positive(),
  githubUrl: webUrl.regex(REPOSITORY_PATTERN),
  liveUrl: optionalUrl,
  description: text,
  problemStatement: text,
  solution: text,
  image: z.string().regex(/^\/assets\/projects\/[a-z0-9-]+\/image\.(png|jpe?g|webp|avif)$/),
  technologies: z.array(text),
  highlights: z.array(text),
  category: z.enum(PROJECT_CATEGORIES),
  status: z.enum(PROJECT_STATUSES),
  completedYear: z.number().int().min(2000).max(2100),
  showOnHome: z.boolean(),
  caseStudy: caseStudySchema,
}).refine(project => !project.showOnHome || project.caseStudy.discriminant, {
  path: ['caseStudy'],
  message: 'A featured project needs a detailed case study',
})

const liveUrlOverrideSchema = z.discriminatedUnion('discriminant', [
  z.object({ discriminant: z.literal('keep'), value: emptyValue }),
  z.object({ discriminant: z.literal('replace'), value: webUrl }),
  z.object({ discriminant: z.literal('remove'), value: emptyValue }),
])

const repositoryName = z.string().regex(REPOSITORY_NAME_PATTERN, 'Use the lowercase GitHub repository name')
const uniqueRepos = (items: { repo: string }[]) => new Set(items.map(({ repo }) => repo)).size === items.length

export const archiveSchema = z.object({
  items: z.array(z.object({ repo: repositoryName, description: text }))
    .refine(uniqueRepos, 'Use one description per repository'),
})

export const projectOverridesSchema = z.object({
  notes: z.string(),
  items: z.array(
    z.object({
      repo: repositoryName,
      title: z.string(),
      description: z.string(),
      hidden: z.boolean().optional(),
      liveUrl: liveUrlOverrideSchema,
    })
  ).refine(uniqueRepos, {
    message: 'Use one correction per repository',
  }),
})

export const TIMELINE_TYPES = ['work', 'education', 'achievement', 'project'] as const

const yearMonth = z.string().regex(MONTH_PATTERN, 'Use YYYY-MM')
const titled = z.array(z.object({ title: text, description: text }))

// Only the home page can use relative case-study fragments.
const pages = ['/', ...SEO_PAGE_PATHS, '/projects/[a-z0-9-]+', '/journal/[a-z0-9-]+', '/services/[a-z0-9-]+'].join('|')
const linkPattern = (home: boolean) => new RegExp(
  `^(?:${pages}|${home ? '/?' : '/'}#project-[a-z0-9-]+|/about#[a-z0-9-]+|https://\\S+)$`
)
export const HOME_LINK_PATTERN = linkPattern(true)
export const SERVICE_LINK_PATTERN = linkPattern(false)
const link = (pattern: RegExp) => text.regex(pattern).refine(
  (href) => !href.startsWith('https:') || webUrl.safeParse(href).success,
  'Enter a valid HTTPS URL or a public page'
)

export const homeSchema = z.object({
  headline: z.array(z.object({ word: text, accent: z.boolean() })).min(1),
  lead: text,
  detail: text,
  config: z.array(z.object({ key: text, value: text.max(60) })),
  capabilities: z.array(z.object({ name: text, tools: text, evidence: text, href: link(HOME_LINK_PATTERN), link: text })),
  aboutParagraphs: z.array(text).min(1),
})

export const aboutSchema = z.object({
  paragraphs: z.array(text).min(1),
  capabilities: titled,
})

export const timelineSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().regex(SLUG_PATTERN),
        type: z.enum(TIMELINE_TYPES),
        title: text,
        organization: text,
        location: z.string(),
        date: yearMonth,
        endDate: yearMonth.or(z.literal('')),
        description: text,
        highlights: z.array(text),
        technologies: z.array(text),
        th: z.object({ title: text, description: text, highlights: z.array(text), commitMessage: text }),
        commit: z.object({ hash: text, message: text, world: text }),
      }).refine((entry) => !entry.endDate || entry.endDate >= entry.date, {
        message: 'End date must follow the start date',
      })
    )
    .min(1)
    .refine((items) => new Set(items.map((item) => item.id)).size === items.length, {
      message: 'Timeline anchor ids must be unique',
    }),
})

export const servicesSchema = z.object({
  offers: z.array(
    z.object({
      slug: text.max(72).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      title: text,
      heading: text.max(95),
      summary: text.max(200),
      questions: z.array(z.object({ question: text, answer: text })).min(1),
      brief: z.array(text).min(1),
      guides: z.array(text.regex(SLUG_PATTERN)).refine(items => new Set(items).size === items.length, 'Duplicate article slug'),
      suitableFor: text,
      deliverable: text,
      features: z.array(text),
      exampleName: text,
      exampleHref: link(SERVICE_LINK_PATTERN),
      /** Optional starting price shown on the services pages, e.g. "From ฿25,000". */
      startingPrice: z.string().trim().optional(),
    })
  ).min(1).refine(offers => new Set(offers.map(item => item.slug)).size === offers.length, {
    message: 'Each service needs a distinct URL',
  }),
  process: titled,
})

export const bookingSchema = z.object({
  timeSlots: z.array(z.object({ time: text, type: text, description: text })),
  topics: titled,
  preparation: titled,
})

export { articleSchema } from '../journal/model'
