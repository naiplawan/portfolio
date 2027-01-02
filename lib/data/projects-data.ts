import type { Locale } from '../i18n';
import type { Project } from '../types/types';
import { getProjectsWithFallback, type ProjectArchive } from '../utils/github-sync';
import { ARCHIVE_TH, PROJECT_OVERRIDES, SITE } from '../content';
import { getCuratedProjects } from './featured-projects';

const repositoryKey = (url: string) => url.replace(/\/+$/, '').toLowerCase();

/** Editorial corrections belong to the profile's owner, even if the API account changes. */
export function applyProjectOverrides(projects: readonly Project[], locale: Locale = 'en', site?: import('../studio/control').Site): Project[] {
  const curated = new Map(getCuratedProjects(locale, site).map((item) => [repositoryKey(item.githubUrl), item]));
  const owner = repositoryKey(SITE.github);
  const thai = locale === 'th'
    ? new Map(ARCHIVE_TH.items.map((item) => [`${owner}/${item.repo}`, item.description]))
    : undefined;
  const corrections = new Map(PROJECT_OVERRIDES.items.map((item) => [`${owner}/${item.repo}`, item]));

  const visible = projects.filter((project) => {
    const key = repositoryKey(project.githubUrl);
    return curated.has(key) || !corrections.get(key)?.hidden;
  });

  return visible.map((project) => {
    const key = repositoryKey(project.githubUrl);
    const study = curated.get(key);
    if (study) {
      // Editorial content replaces the homepage. The API owns the repository identity.
      const { liveUrl: _stale, ...repository } = project;
      return { ...repository, ...study, id: project.id, githubUrl: project.githubUrl };
    }

    const correction = corrections.get(key);
    const description = thai?.get(key) ?? correction?.description;
    if (!correction && !description) return project;
    const { title, liveUrl } = correction ?? {};
    const { liveUrl: originalUrl, ...rest } = project;
    const url = !liveUrl || liveUrl.discriminant === 'keep' ? originalUrl : liveUrl.value;
    return {
      ...rest,
      ...(title && { title }),
      ...(description && { description, problemStatement: description }),
      ...(url && { liveUrl: url }),
    };
  });
}

/** Next caches GitHub's response. Apply the current editor data on each render. */
export async function getProjectArchive(locale: Locale = 'en', site?: import('../studio/control').Site): Promise<ProjectArchive> {
  const result = await getProjectsWithFallback();
  return { source: result.source, projects: applyProjectOverrides(result.projects, locale, site) };
}
