import { readProjects, type CuratedItem } from '@/lib/content/projects'
import type { Locale } from '@/lib/i18n'
import type { Project } from '@/lib/types/types'

const toProject = (item: CuratedItem, locale: Locale): Project => {
  const copy = locale === 'th' ? item.th : item
  return {
    id: item.githubRepoId,
    title: item.title,
    description: copy.description,
    problemStatement: copy.problemStatement,
    solution: copy.solution,
    image: item.image,
    technologies: item.technologies,
    githubUrl: item.githubUrl,
    ...(item.liveUrl && { liveUrl: item.liveUrl }),
    ...(item.highlights.length > 0 && { highlights: item.highlights }),
    category: item.category,
    status: item.status,
    featured: item.showOnHome,
    completedYear: item.completedYear,
  }
}

function story(item: CuratedItem, locale: Locale) {
  const common = toProject(item, locale)
  const { headline, label } = locale === 'th' ? item.th : item
  const base = { ...common, slug: item.slug, label, headline }
  if (!item.caseStudy.discriminant) return base

  const value = item.caseStudy.value
  const copy = locale === 'th' ? value.th : value
  return {
    ...base,
    contribution: copy.contribution,
    designDecision: copy.designDecision,
    businessImpact: { businessOutcome: copy.outcome },
    screenshot: {
      alt: copy.screenshotAlt,
      width: value.screenshotWidth,
      height: value.screenshotHeight,
      caption: copy.screenshotCaption,
    },
  }
}

export type ProjectStory = ReturnType<typeof story>

/** Project URLs and titles are shared. Only public fields go into a story. */
export function getProjectStories(locale: Locale) {
  return readProjects().map(item => story(item, locale))
}

export function getCuratedProjects(locale: Locale = 'en'): readonly Project[] {
  return getProjectStories(locale)
}

export function getFeaturedProjects(locale: Locale = 'en') {
  return readProjects().filter(item => item.showOnHome).map(item => story(item, locale))
    .filter(project => 'screenshot' in project)
}
