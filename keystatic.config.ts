import { articleSlug, categories, demos, languages, visuals } from './lib/journal/options'
import { collection, config, fields, singleton } from '@keystatic/core'
import {
  EMAIL_PATTERN,
  HOME_LINK_PATTERN,
  MONTH_PATTERN,
  PHONE_PATTERN,
  PROFILE_PATTERN,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  REPOSITORY_NAME_PATTERN,
  REPOSITORY_PATTERN,
  SEO_PAGE_PATHS,
  SERVICE_LINK_PATTERN,
  SLUG_PATTERN,
  TIMELINE_TYPES,
} from './lib/content/schemas'

/**
 * Content schema for the Keystatic admin at /keystatic. Local files in
 * development; commits to `content/*` branches on GitHub in production.
 * Set NEXT_PUBLIC_KEYSTATIC_STORAGE=github to use GitHub mode under `next dev`
 * (needed once to create the GitHub App, and to test the production flow).
 *
 * Page settings and collections are stored as JSON under `content/` and
 * validated by the zod schemas in `lib/content/schemas.ts`. Keep both in sync;
 * `lib/content/__tests__/content.test.ts` fails when they disagree.
 */

const json = { data: 'json' } as const
const yearMonth = { regex: MONTH_PATTERN, message: 'Use YYYY-MM' }
const oneOrMore = { length: { min: 1 } }
const positive = { isRequired: true, min: 1 } as const

const required = { isRequired: true } as const
const textList = (label: string, itemLabel: string) =>
  fields.array(fields.text({ label: itemLabel, validation: required }), {
    label,
    itemLabel: (props) => props.value,
  })
const multiline = (label: string, description?: string) =>
  fields.text({ label, multiline: true, validation: required, ...(description && { description }) })
const titled = (label: string) =>
  fields.array(
    fields.object({
      title: fields.text({ label: 'Title', validation: required }),
      description: multiline('Description'),
    }),
    { label, itemLabel: (props) => props.fields.title.value }
  )
const linkDescription =
  'A case study anchor such as /#project-perd-wai (or #project-perd-wai on the home page), or /about#<timeline id>. The tests check that the target exists.'
const linkTarget = (label: string, regex: RegExp) => fields.text({
  label,
  description: linkDescription,
  validation: { ...required, pattern: { regex, message: 'Use a public page, a case study or timeline link, or an HTTPS URL' } },
})
const notes = fields.text({
  label: 'Editor notes',
  description: 'Sources and checks behind this content. Not shown on the site.',
  multiline: true,
})

const repositoryName = fields.text({
  label: 'Repository name',
  description: 'Lowercase GitHub repository name, e.g. layer-3d.',
  validation: { ...required, pattern: { regex: REPOSITORY_NAME_PATTERN, message: 'Use the lowercase repository name' } },
})

const singletons = {
  site: singleton({
    label: 'Site & contact',
    path: 'content/site',
    format: json,
    schema: {
      name: fields.text({ label: 'Name', validation: { isRequired: true } }),
      jobTitle: fields.text({ label: 'Job title', validation: { isRequired: true } }),
      company: fields.text({ label: 'Company', validation: { isRequired: true } }),
      location: fields.text({ label: 'Location', validation: { isRequired: true } }),
      phone: fields.text({
        label: 'Phone',
        validation: { ...required, pattern: { regex: PHONE_PATTERN, message: 'Include the country code, e.g. +66 91 234 5678' } },
      }),
      email: fields.text({
        label: 'Email',
        validation: { ...required, pattern: { regex: EMAIL_PATTERN, message: 'Enter a valid email address' } },
      }),
      github: fields.text({
        label: 'GitHub URL',
        validation: { ...required, pattern: { regex: PROFILE_PATTERN, message: 'Use https://github.com/<owner>' } },
      }),
      linkedin: fields.url({ label: 'LinkedIn URL', validation: { isRequired: true } }),
      facebook: fields.url({ label: 'Facebook URL', validation: { isRequired: true } }),
      x: fields.url({ label: 'X URL' }),
      instagram: fields.url({ label: 'Instagram URL' }),
      threads: fields.url({ label: 'Threads URL' }),
      line: fields.text({
        label: 'LINE add-friend link',
        description: 'A https://line.me/… or https://lin.ee/… link. Leave empty to hide the LINE button.',
      }),
    },
  }),
  seo: singleton({
    label: 'SEO',
    path: 'content/seo',
    format: json,
    schema: {
      personSummary: fields.text({
        label: 'Person summary',
        description:
          'One citable sentence in the third person. Used in the first FAQ answer, JSON-LD and llms.txt.',
        multiline: true,
        validation: { isRequired: true, length: { max: 320 } },
      }),
      homeTitle: fields.text({ label: 'Home page title', validation: { isRequired: true } }),
      defaultTitle: fields.text({ label: 'Default title', validation: { isRequired: true } }),
      defaultDescription: fields.text({
        label: 'Default description',
        multiline: true,
        validation: { isRequired: true },
      }),
      socialDescription: fields.text({
        label: 'Default X/Twitter description',
        multiline: true,
        validation: { isRequired: true },
      }),
      keywords: fields.array(fields.text({ label: 'Keyword', validation: { isRequired: true } }), {
        label: 'Keywords',
        itemLabel: (props) => props.value,
      }),
      knowsAbout: fields.array(fields.text({ label: 'Skill', validation: { isRequired: true } }), {
        label: 'Skills (knowsAbout)',
        validation: oneOrMore,
        description: 'Listed in the Person JSON-LD and llms.txt.',
        itemLabel: (props) => props.value,
      }),
      manifestDescription: fields.text({
        label: 'Web app manifest description',
        multiline: true,
        validation: { isRequired: true },
      }),
      pages: fields.array(
        fields.object({
          path: fields.select({
            label: 'Page',
            options: SEO_PAGE_PATHS.map((path) => ({ label: path, value: path })),
            defaultValue: '/about',
          }),
          title: fields.text({ label: 'Title', validation: { isRequired: true } }),
          description: fields.text({
            label: 'Meta description',
            multiline: true,
            validation: { isRequired: true, length: { max: 200 } },
          }),
        }),
        {
          label: 'Pages',
          validation: { length: { min: SEO_PAGE_PATHS.length, max: SEO_PAGE_PATHS.length } },
          itemLabel: (props) => props.fields.path.value,
        }
      ),
    },
  }),
  faq: singleton({
    label: 'FAQ',
    path: 'content/faq',
    format: json,
    schema: {
      items: fields.array(
        fields.object({
          question: fields.text({ label: 'Question', validation: { isRequired: true } }),
          usePersonSummary: fields.checkbox({
            label: 'Answer with the person summary (SEO)',
            defaultValue: false,
          }),
          answer: fields.text({
            label: 'Answer',
            description:
              'Use {{email}} for the current contact address. Leave empty when using the person summary.',
            multiline: true,
          }),
        }),
        { label: 'Questions', validation: oneOrMore, itemLabel: (props) => props.fields.question.value }
      ),
    },
  }),
  home: singleton({
    label: 'Home page',
    path: 'content/home',
    format: json,
    schema: {
      headline: fields.array(
        fields.object({
          word: fields.text({ label: 'Word', validation: required }),
          accent: fields.checkbox({ label: 'Accent colour', defaultValue: false }),
        }),
        {
          label: 'Hero headline',
          validation: oneOrMore,
          description: 'One word per item; keep headings short. English headlines end with a full stop.',
          itemLabel: (props) => props.fields.word.value,
        }
      ),
      lead: multiline('Hero introduction', 'Use {{firstName}} for the current first name.'),
      detail: multiline('Availability below the portrait'),
      config: fields.array(
        fields.object({
          key: fields.text({ label: 'Key', validation: required }),
          value: fields.text({
            label: 'Value',
            description: 'Shown as code: include the quotes or brackets, e.g. "Bangkok, TH". Keep it under 60 characters so the typing animation stays short.',
            validation: { isRequired: true, length: { max: 60 } },
          }),
        }),
        { label: 'rachaphol.config.ts lines', itemLabel: (props) => props.fields.key.value }
      ),
      capabilities: fields.array(
        fields.object({
          name: fields.text({ label: 'Name', validation: required }),
          tools: fields.text({ label: 'Tools', description: 'Separate with " · ".', validation: required }),
          evidence: multiline('Evidence'),
          href: linkTarget('Link target', HOME_LINK_PATTERN),
          link: fields.text({ label: 'Link text', validation: required }),
        }),
        { label: 'Capabilities', itemLabel: (props) => props.fields.name.value }
      ),
      aboutParagraphs: fields.array(multiline('Paragraph'), {
        label: 'About section paragraphs',
        validation: oneOrMore,
        itemLabel: (props) => props.value.slice(0, 60),
      }),
    },
  }),
  about: singleton({
    label: 'About page',
    path: 'content/about',
    format: json,
    schema: {
      paragraphs: fields.array(multiline('Paragraph'), {
        label: 'Introduction',
        validation: oneOrMore,
        description: 'The first paragraph is shown larger.',
        itemLabel: (props) => props.value.slice(0, 60),
      }),
      capabilities: titled('Capabilities'),
    },
  }),
  timeline: singleton({
    label: 'Career timeline',
    path: 'content/timeline',
    format: json,
    schema: {
      items: fields.array(
        fields.object({
          id: fields.text({
            label: 'Anchor id',
            description: 'Used in links such as /about#work-2. Changing it breaks those links.',
            validation: { isRequired: true, pattern: { regex: SLUG_PATTERN, message: 'Lowercase letters, numbers and hyphens' } },
          }),
          type: fields.select({
            label: 'Type',
            options: TIMELINE_TYPES.map((value) => ({ label: value, value })),
            defaultValue: 'work',
          }),
          title: fields.text({ label: 'Title', validation: required }),
          organization: fields.text({ label: 'Organization', validation: required }),
          location: fields.text({ label: 'Location' }),
          date: fields.text({ label: 'Start (YYYY-MM)', validation: { isRequired: true, pattern: yearMonth } }),
          endDate: fields.text({
            label: 'End (YYYY-MM)',
            description: 'Leave empty for a current role.',
            validation: { pattern: { ...yearMonth, regex: new RegExp(`^$|${MONTH_PATTERN.source}`) } },
          }),
          description: multiline('Description'),
          highlights: textList('Highlights', 'Highlight'),
          technologies: textList('Technologies', 'Technology'),
          th: fields.object({
            title: fields.text({ label: 'Title', validation: required }),
            description: multiline('Description'),
            highlights: textList('Highlights', 'Highlight'),
            commitMessage: fields.text({ label: 'Commit message', validation: required }),
          }, { label: 'ภาษาไทย' }),
          commit: fields.object(
            {
              hash: fields.text({ label: 'Commit hash', validation: required }),
              message: fields.text({ label: 'Commit message', validation: required }),
              world: fields.text({ label: 'Level-map world', description: 'e.g. 3-1', validation: required }),
            },
            { label: 'git log entry (home page)' }
          ),
        }),
        {
          label: 'Entries',
          validation: oneOrMore,
          description: 'Shown newest first by start date.',
          itemLabel: (props) => `${props.fields.title.value} — ${props.fields.organization.value}`,
        }
      ),
    },
  }),
  services: singleton({
    label: 'Services page',
    path: 'content/services',
    format: json,
    schema: {
      offers: fields.array(
        fields.object({
          title: fields.text({ label: 'Title', validation: required }),
          slug: fields.text({
            label: 'Service URL slug',
            description: 'Keep the same URL in English and Thai. Do not rename published URLs without a redirect.',
            validation: { ...required, pattern: { regex: articleSlug, message: 'Use lowercase words separated by hyphens' } },
          }),
          heading: fields.text({ label: 'Service page heading and search title', validation: required }),
          summary: multiline('Short answer and search description'),
          questions: fields.array(
            fields.object({ question: multiline('Question'), answer: multiline('Answer') }),
            { label: 'Questions before starting', itemLabel: props => props.fields.question.value }
          ),
          brief: textList('Brief checklist', 'Item'),
          guides: textList('Related article URL slugs', 'Slug'),
          suitableFor: multiline('For'),
          deliverable: multiline('You receive'),
          features: textList('Features', 'Feature'),
          exampleName: fields.text({ label: 'Example link text', validation: required }),
          exampleHref: linkTarget('Example link target', SERVICE_LINK_PATTERN),
          startingPrice: fields.text({
            label: 'Starting price',
            description: 'Shown on the services pages, e.g. "From ฿25,000". Leave empty to hide it.',
          }),
        }),
        { label: 'Offers', itemLabel: (props) => props.fields.title.value }
      ),
      process: titled('Process steps'),
    },
  }),
  booking: singleton({
    label: 'Booking page',
    path: 'content/booking',
    format: json,
    schema: {
      timeSlots: fields.array(
        fields.object({
          time: fields.text({ label: 'Length', description: 'e.g. 30 minutes', validation: required }),
          type: fields.text({ label: 'Name', validation: required }),
          description: fields.text({ label: 'Description', validation: required }),
        }),
        { label: 'Call lengths', itemLabel: (props) => props.fields.time.value }
      ),
      topics: titled('Topics'),
      preparation: titled('Before we meet'),
    },
  }),
  projectOverrides: singleton({
    label: 'GitHub corrections',
    path: 'content/project-overrides',
    format: json,
    schema: {
      notes,
      items: fields.array(
        fields.object({
          repo: repositoryName,
          hidden: fields.checkbox({ label: 'Hide from the Projects page' }),
          title: fields.text({ label: 'Title', description: 'Leave empty to keep the repository name.' }),
          description: fields.text({
            label: 'Description',
            description: 'Leave empty to keep the GitHub description.',
            multiline: true,
          }),
          liveUrl: fields.conditional(
            fields.select({
              label: 'Live URL',
              options: [
                { label: 'Keep the GitHub homepage', value: 'keep' },
                { label: 'Replace with a verified URL', value: 'replace' },
                { label: 'Remove (no longer deployed)', value: 'remove' },
              ],
              defaultValue: 'keep',
            }),
            {
              keep: fields.empty(),
              replace: fields.url({ label: 'Verified URL', validation: required }),
              remove: fields.empty(),
            }
          ),
        }),
        { label: 'Corrections', itemLabel: (props) => props.fields.repo.value }
      ),
    },
  }),
}

const thai = <K extends keyof typeof singletons>(key: K) => ({
  ...singletons[key],
  path: `content/th/${key}`,
  label: singletons[key].label + ' · ไทย',
})

const choices = (items: Record<string, string>) => Object.entries(items).map(([value, label]) => ({ value, label }))
const articleFields = {
  answer: multiline('Short answer', 'The practical takeaway shown directly below the title.'),
  links: fields.array(fields.object({
    label: fields.text({ label: 'Link text', validation: required }),
    href: fields.text({ label: 'Address', description: 'English site path such as /about or a full https:// link.', validation: required }),
  }), { label: 'Sources and further reading', itemLabel: props => props.fields.label.value }),
  measurement: fields.text({ label: 'Measured change', description: 'Optional short value for the home page, such as 60 → 20.' }),
  caption: fields.text({ label: 'Measurement context', description: 'Include units and test conditions. Explain the method in the article.' }),
  topic: fields.text({ label: 'Topic', validation: required }),
  summary: fields.text({ label: 'Summary', multiline: true, validation: { ...required, length: { max: 200 } } }),
  sections: fields.array(fields.object({
    heading: fields.text({ label: 'Section heading', validation: required }),
    body: multiline('Body', 'Separate paragraphs with a blank line.'),
    language: fields.select({ label: 'Code language', options: choices(languages), defaultValue: 'typescript' }),
    code: fields.text({ label: 'Code example (optional)', multiline: true }),
  }), { label: 'Sections', validation: oneOrMore, itemLabel: props => props.fields.heading.value }),
}

export default config({
  storage:
    process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE !== 'github'
      ? { kind: 'local' }
      : { kind: 'github', repo: { owner: 'naiplawan', name: 'portfolio' }, branchPrefix: 'content/' },
  ui: {
    brand: { name: 'Portfolio content' },
    navigation: {
      Settings: ['site', 'seo'],
      Home: ['home', 'faq'],
      About: ['about', 'timeline'],
      Services: ['services', 'booking'],
      Projects: ['projects', 'projectOverrides'],
      Writing: ['journal'],
      'ภาษาไทย': ['homeTh', 'faqTh', 'aboutTh', 'servicesTh', 'bookingTh', 'archiveTh', 'seoTh'],
    },
  },
  singletons: {
    ...singletons,
    homeTh: thai('home'),
    faqTh: thai('faq'),
    aboutTh: thai('about'),
    servicesTh: thai('services'),
    bookingTh: thai('booking'),
    seoTh: thai('seo'),
    archiveTh: singleton({
      label: 'คำอธิบายโปรเจกต์ GitHub',
      path: 'content/th/archive',
      format: json,
      schema: {
        items: fields.array(
          fields.object({ repo: repositoryName, description: multiline('คำอธิบายภาษาไทย') }),
          { label: 'โปรเจกต์ที่ไม่มีหน้ากรณีศึกษา', itemLabel: props => props.fields.repo.value }
        ),
      },
    }),
  },
  collections: {
    journal: collection({
      label: 'Journal seed (local preview only)',
      path: 'content/journal/*',
      format: json,
      slugField: 'title',
      columns: ['status', 'category', 'date', 'title'],
      schema: {
        title: fields.slug({
          name: { label: 'Title', validation: required },
          slug: { label: 'Slug', validation: { pattern: { regex: articleSlug, message: 'Use lowercase letters, numbers and hyphens' } } },
        }),
        date: fields.date({ label: 'Published', validation: required }),
        status: fields.select({ label: 'Visibility', defaultValue: 'draft', options: choices({ draft: 'Hidden from site', published: 'Published' }), description: 'Saved files are visible in the public Git repository. Keep private drafts in Studio.' }),
        updated: fields.date({ label: 'Last revised' }),
        featured: fields.checkbox({ label: 'Feature on the journal', defaultValue: false }),
        category: fields.select({ label: 'Category', options: Object.entries(categories).map(([value, item]) => ({ value, label: item.en })), defaultValue: 'engineering' }),
        tags: textList('Tags (1 to 8)', 'Tag'),
        visual: fields.select({ label: 'Cover illustration', options: choices(visuals), defaultValue: 'window' }),
        demo: fields.select({ label: 'Interactive example', options: choices(demos), defaultValue: 'none' }),
        ...articleFields,
        th: fields.object({
          title: fields.text({ label: 'Title', validation: required }),
          ...articleFields,
        }, { label: 'ภาษาไทย' }),
      },
    }),
    projects: collection({
      label: 'Curated projects',
      path: 'content/projects/*',
      format: json,
      slugField: 'title',
      columns: ['order', 'title'],
      schema: {
        title: fields.slug({
          name: { label: 'Title', validation: required },
          slug: {
            label: 'Slug',
            validation: { pattern: { regex: SLUG_PATTERN, message: 'Use lowercase letters, numbers and hyphens' } },
            description: 'File name, screenshot folder and home page anchor (/#project-<slug>).',
          },
        }),
        order: fields.integer({
          label: 'Order',
          description: 'Lower numbers come first on the home page and in the fallback list.',
          validation: required,
        }),
        notes,
        label: fields.text({ label: 'Short project type', validation: required }),
        headline: fields.text({ label: 'Headline', validation: required }),
        th: fields.object({
          label: fields.text({ label: 'Short project type', validation: required }),
          headline: fields.text({ label: 'Headline', validation: required }),
          description: multiline('Description'),
          problemStatement: multiline('Problem'),
          solution: multiline('Solution'),
        }, { label: 'ภาษาไทย' }),
        githubRepoId: fields.integer({
          label: 'GitHub repository id',
          description: 'From api.github.com/repos/<owner>/<repo> → id.',
          validation: positive,
        }),
        githubUrl: fields.text({
          label: 'GitHub URL',
          validation: { ...required, pattern: { regex: REPOSITORY_PATTERN, message: 'Use https://github.com/<owner>/<repo>' } },
        }),
        liveUrl: fields.url({ label: 'Live URL', description: 'Leave empty when there is no verified deployment.' }),
        description: fields.text({ label: 'Description', multiline: true, validation: required }),
        problemStatement: fields.text({ label: 'Hypothesis (problem)', multiline: true, validation: required }),
        solution: fields.text({ label: 'Method (solution)', multiline: true, validation: required }),
        image: fields.image({
          label: 'Screenshot',
          directory: 'public/assets/projects',
          publicPath: '/assets/projects/',
          validation: required,
        }),
        technologies: textList('Technologies', 'Technology'),
        highlights: textList('Highlights', 'Highlight'),
        category: fields.select({
          label: 'Category',
          options: PROJECT_CATEGORIES.map((value) => ({ label: value, value })),
          defaultValue: 'web',
        }),
        status: fields.select({
          label: 'Status',
          options: PROJECT_STATUSES.map((value) => ({ label: value, value })),
          defaultValue: 'live',
        }),
        completedYear: fields.integer({ label: 'Year', validation: { isRequired: true, min: 2000, max: 2100 } }),
        showOnHome: fields.checkbox({ label: 'Feature on home page (requires a case study)', defaultValue: false }),
        caseStudy: fields.conditional(
          fields.checkbox({ label: 'Include a detailed case study', defaultValue: false }),
          {
            true: fields.object({
              contribution: fields.text({ label: 'My contribution', multiline: true, validation: required }),
              designDecision: fields.text({ label: 'Key decision', multiline: true, validation: required }),
              outcome: fields.text({ label: 'Result', multiline: true, validation: required }),
              screenshotAlt: fields.text({ label: 'Screenshot alt text', validation: required }),
              screenshotCaption: fields.text({ label: 'Screenshot caption', validation: required }),
              th: fields.object({
                contribution: multiline('My contribution'),
                designDecision: multiline('Key decision'),
                outcome: multiline('Result'),
                screenshotAlt: multiline('Screenshot alt text'),
                screenshotCaption: multiline('Screenshot caption'),
              }, { label: 'ภาษาไทย' }),
              screenshotWidth: fields.integer({
                label: 'Screenshot width (px)',
                description: 'Must match the image file; the tests check it.',
                validation: positive,
              }),
              screenshotHeight: fields.integer({ label: 'Screenshot height (px)', validation: positive }),
            }),
            false: fields.empty(),
          }
        ),
      },
    }),
  },
})
