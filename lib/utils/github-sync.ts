// GitHub to Project transformation utilities
import { githubAPI, GITHUB_USERNAME, type GitHubRepo } from '../github-api';
import { getCuratedProjects } from '../data/featured-projects';
import type { Project } from '../types/types';

interface GitHubToProjectOptions {
  includeForks?: boolean;
  minStars?: number;
  excludeTopics?: string[];
  onlyTopics?: string[];
  sortBy?: 'stars' | 'updated' | 'name';
}

/**
 * Transform a GitHub repository into a Project object
 */
export function githubRepoToProject(
  repo: GitHubRepo,
  username: string,
  options: GitHubToProjectOptions = {}
): Project | null {
  const {
    includeForks = false,
    minStars = 0,
    excludeTopics = [],
    onlyTopics = [],
  } = options;

  if (repo.owner.login.toLowerCase() !== username.toLowerCase()) return null;

  // Skip forks if not included
  if (!includeForks && repo.fork) {
    return null;
  }

  // Skip if below minimum stars
  if (repo.stargazers_count < minStars) {
    return null;
  }

  // Filter by topics if specified
  const repoTopics = repo.topics || [];
  if (onlyTopics.length > 0) {
    if (!onlyTopics.some(topic => repoTopics.includes(topic))) {
      return null;
    }
  }

  if (excludeTopics.length > 0) {
    if (excludeTopics.some(topic => repoTopics.includes(topic))) {
      return null;
    }
  }

  // Determine status based on repo data
  const isRecentlyUpdated = () => {
    const updatedAt = new Date(repo.updated_at);
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setUTCMonth(threeMonthsAgo.getUTCMonth() - 3);
    return updatedAt > threeMonthsAgo;
  };

  const status: Project['status'] = repo.archived
    ? 'archived'
    : isRecentlyUpdated()
    ? 'live'
    : 'development';

  // Determine category based on topics/language
  const determineCategory = (repo: GitHubRepo): Project['category'] => {
    const topics = repo.topics || [];
    const topicLower = topics.map((t: string) => t.toLowerCase());

    if (topicLower.includes('web') || topicLower.includes('frontend') || topicLower.includes('website')) {
      return 'web';
    }
    if (topicLower.includes('mobile') || topicLower.includes('ios') || topicLower.includes('android')) {
      return 'mobile';
    }
    if (topicLower.includes('api') || topicLower.includes('backend') || topicLower.includes('server')) {
      return 'backend';
    }
    if (topicLower.includes('ml') || topicLower.includes('ai') || topicLower.includes('machine-learning')) {
      return 'ai';
    }
    if (topicLower.includes('game') || topicLower.includes('gaming')) {
      return 'gaming';
    }
    if (topicLower.includes('tool') || topicLower.includes('utility') || topicLower.includes('cli')) {
      return 'tools';
    }
    return 'other';
  };

  // Extract technologies from language and topics
  const extractTechnologies = (repo: GitHubRepo): string[] => {
    const technologies: string[] = [];

    // Add primary language
    if (repo.language) {
      technologies.push(repo.language);
    }

    // Add relevant topics as technologies
    const techTopics = repo.topics?.filter((topic: string) => {
      const lower = topic.toLowerCase();
      return ['react', 'vue', 'angular', 'nextjs', 'typescript', 'javascript', 'python', 'go', 'rust', 'java', 'docker', 'kubernetes', 'nodejs', 'express', 'mongodb', 'postgresql'].includes(lower);
    }) || [];

    technologies.push(...techTopics);

    return [...new Set(technologies)]; // Remove duplicates
  };

  // Generate a problem statement based on repo description
  const generateProblemStatement = (repo: GitHubRepo): string => {
    if (repo.description) {
      return repo.description;
    }
    return `A ${repo.language || 'software'} project to solve a specific problem.`;
  };

  // Generate a solution based on repo data
  const generateSolution = (repo: GitHubRepo): string => {
    const parts: string[] = [];

    if (repo.language) {
      parts.push(`Built with ${repo.language}`);
    }

    if (repo.stargazers_count > 0) {
      parts.push(`⭐ ${repo.stargazers_count} stars`);
    }

    if (repo.forks_count > 0) {
      parts.push(`🍴 ${repo.forks_count} forks`);
    }

    return parts.length > 0 ? parts.join(' • ') : 'A software project with innovative solutions.';
  };

  // Generate placeholder image URL (using GitHub's default repo icon)
  const generateImage = (repo: GitHubRepo): string => {
    const revision = repo.updated_at.replace(/\D/g, '');
    return `https://opengraph.githubassets.com/${revision}/${repo.owner.login}/${repo.name}`;
  };

  // Generate highlights from topics
  const generateHighlights = (repo: GitHubRepo): string[] => {
    const highlights: string[] = [];

    if (repo.topics) {
      highlights.push(...repo.topics.slice(0, 5));
    }

    // Add stats as highlights
    if (repo.stargazers_count > 10) {
      highlights.push(`${repo.stargazers_count}+ stars`);
    }
    if (repo.forks_count > 5) {
      highlights.push(`${repo.forks_count}+ forks`);
    }
    if (repo.has_wiki) {
      highlights.push('Documentation');
    }
    if (repo.has_pages) {
      highlights.push('GitHub Pages');
    }

    return highlights.slice(0, 6);
  };

  const completedYear = new Date(repo.created_at).getUTCFullYear();

  return {
    id: repo.id,
    title: repo.name.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()), // Convert kebab-case to Title Case
    description: repo.description || `A ${repo.language || 'software'} project on GitHub`,
    problemStatement: generateProblemStatement(repo),
    solution: generateSolution(repo),
    image: generateImage(repo),
    technologies: extractTechnologies(repo),
    githubUrl: repo.html_url,
    liveUrl: repo.homepage || undefined,
    highlights: generateHighlights(repo),
    category: determineCategory(repo),
    status,
    featured: repo.stargazers_count >= 10, // Auto-feature repos with 10+ stars
    completedYear,
    metrics: {
      users: repo.forks_count > 0 ? `${repo.forks_count} forks` : undefined,
      performance: repo.stargazers_count > 0 ? `${repo.stargazers_count} star${repo.stargazers_count === 1 ? '' : 's'}` : undefined,
      responseTime: repo.updated_at ? `Updated ${new Date(repo.updated_at).toLocaleDateString('en-US', { timeZone: 'UTC' })}` : undefined,
    },
  };
}

/**
 * Fetch and transform GitHub repositories into Projects
 */
export async function fetchProjectsFromGitHub(
  username = GITHUB_USERNAME,
  options: GitHubToProjectOptions = {}
): Promise<readonly Project[]> {
  const repos = await githubAPI.getUserRepos(username);
  // GitHub already returns repositories in most recently updated order.
  if (options.sortBy === 'stars') {
    repos.sort((a, b) => b.stargazers_count - a.stargazers_count);
  }
  const projects = repos
    .map((repo) => githubRepoToProject(repo, username, options))
    .filter((project): project is Project => project !== null);
  if (options.sortBy === 'name') projects.sort((a, b) => a.title.localeCompare(b.title));
  return projects;
}

export interface ProjectArchive {
  projects: readonly Project[];
  source: 'github' | 'fallback';
}

export async function getProjectsWithFallback(
  username = GITHUB_USERNAME,
  options: GitHubToProjectOptions = {}
): Promise<ProjectArchive> {
  try {
    // A successful empty or fully filtered result is authoritative.
    return { projects: await fetchProjectsFromGitHub(username, options), source: 'github' };
  } catch (error) {
    console.warn('GitHub API failed, using curated projects:', error);
    // Local records have no star counts or repository topics to check against.
    const needsMetadata = (options.minStars ?? 0) > 0 || options.onlyTopics?.length || options.excludeTopics?.length;
    const owner = `https://github.com/${username.toLowerCase()}/`;
    const projects = needsMetadata ? [] : getCuratedProjects()
      .filter((project) => project.githubUrl.toLowerCase().startsWith(owner));
    if (options.sortBy === 'name') projects.sort((a, b) => a.title.localeCompare(b.title));
    return { projects, source: 'fallback' };
  }
}

export type ProjectSyncOptions = GitHubToProjectOptions;
