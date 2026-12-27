// Server-only GitHub client. Only public owner repositories are requested.
import { SOCIAL_LINKS } from './constants';

import {
  validateGitHubUser,
  validateGitHubRepos,
  validateGitHubEvents,
  GitHubUser,
  GitHubRepo,
  GitHubStatsData,
  getLanguageColor,
} from './validations/github';

// Re-export types for backwards compatibility
export type { GitHubUser, GitHubRepo, GitHubStatsData };

interface LanguageStats {
  [language: string]: number;
}

export const GITHUB_USERNAME = process.env.GITHUB_USERNAME || process.env.NEXT_PUBLIC_GITHUB_USERNAME
  || new URL(SOCIAL_LINKS.github).pathname.split('/').filter(Boolean)[0];
const GITHUB_API_BASE = 'https://api.github.com';
// Use server-only token — never expose to client bundle
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

// Default fallback contribution count (configurable via env)
const DEFAULT_CONTRIBUTION_COUNT = parseInt(
  process.env.DEFAULT_CONTRIBUTION_COUNT || '250',
  10
);

// Retrying a rejected request or an exhausted quota immediately is unhelpful.
class GitHubRequestError extends Error {}

class GitHubAPIService {
  constructor(private readonly token = GITHUB_TOKEN) {}

  private async fetchWithRetry(url: string, retries = 3): Promise<unknown> {
    let token = this.token;
    const request = () => fetch(url, {
      headers: {
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'Portfolio-App',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 3600 },
    });

    for (let attempt = 1; ; attempt++) {
      try {
        let response = await request();
        // Public repositories still work when a configured token has expired.
        if (response.status === 401 && token) {
          token = undefined;
          response = await request();
        }
        if (response.ok) return await response.json();
        if (response.status >= 400 && response.status < 500) {
          throw new GitHubRequestError(`GitHub API rejected the request (${response.status})`);
        }
        throw new Error(`GitHub API error: ${response.status}`);
      } catch (error) {
        if (error instanceof GitHubRequestError || attempt >= retries) throw error;
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }
  }

  async getUserInfo(): Promise<GitHubUser> {
    const data = await this.fetchWithRetry(`${GITHUB_API_BASE}/users/${GITHUB_USERNAME}`);
    return validateGitHubUser(data);
  }

  async getUserRepos(username = GITHUB_USERNAME): Promise<GitHubRepo[]> {
    const repos = new Map<number, GitHubRepo>();
    let page = 1;
    const perPage = 100;

    while (true) {
      // Request additional fields: topics, homepage, etc.
      const pageData = await this.fetchWithRetry(
        `${GITHUB_API_BASE}/users/${encodeURIComponent(username)}/repos?` +
        `per_page=${perPage}&page=${page}&sort=updated&` +
        `type=owner`
      );

      // Validate the page data
      const pageRepos = validateGitHubRepos(pageData);

      if (pageRepos.length === 0) break;
      // Repository activity can shift page boundaries between requests.
      for (const repo of pageRepos) {
        if (!repos.has(repo.id)) repos.set(repo.id, repo);
      }

      if (pageRepos.length < perPage) break;
      page++;
    }

    return Array.from(repos.values());
  }

  async getContributionStats(): Promise<number> {
    try {
      // GitHub's contribution data is not directly available via API
      // We'll estimate based on recent commit activity
      const since = new Date();
      since.setFullYear(since.getFullYear() - 1);

      const eventsData = await this.fetchWithRetry(
        `${GITHUB_API_BASE}/users/${GITHUB_USERNAME}/events?per_page=100`
      );

      // Validate events data
      const events = validateGitHubEvents(eventsData);

      // Count push events as a proxy for contributions
      const pushEvents = events.filter((event) =>
        event.type === 'PushEvent' &&
        new Date(event.created_at) >= since
      );

      // Estimate contributions (each push event might have multiple commits)
      return pushEvents.reduce((total, event) => {
        return total + (event.payload?.commits?.length || 1);
      }, 0);
    } catch (error) {
      console.warn('Could not fetch contribution stats:', error);
      return DEFAULT_CONTRIBUTION_COUNT; // Use configurable fallback
    }
  }

  calculateLanguageStats(repos: GitHubRepo[]): { name: string; percentage: number; color: string }[] {
    const languageCounts: LanguageStats = {};
    let totalCount = 0;

    // Single loop: count languages and total in one pass
    for (const repo of repos) {
      if (repo.language) {
        languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1;
        totalCount++;
      }
    }

    if (totalCount === 0) {
      return [{ name: 'No languages detected', percentage: 100, color: getLanguageColor('Other') }];
    }

    // Convert to array, sort, and take top 5 in one operation
    return Object.entries(languageCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([language, count]) => ({
        name: language,
        percentage: Math.round((count / totalCount) * 100),
        color: getLanguageColor(language)
      }));
  }

  async getGitHubStats(): Promise<GitHubStatsData> {
    try {
      const [userInfo, repos, contributions] = await Promise.all([
        this.getUserInfo(),
        this.getUserRepos(),
        this.getContributionStats()
      ]);

      // Combine reduce operations into a single loop for better performance
      let totalStars = 0;
      let totalForks = 0;
      for (const repo of repos) {
        totalStars += repo.stargazers_count;
        totalForks += repo.forks_count;
      }

      const topLanguages = this.calculateLanguageStats(repos);

      return {
        totalRepos: userInfo.public_repos,
        totalStars,
        totalForks,
        totalCommits: contributions,
        topLanguages,
        contributions,
        isLoading: false
      };
    } catch (error) {
      console.error('Error fetching GitHub stats:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const githubAPI = new GitHubAPIService();

// Re-export the class for testing
export { GitHubAPIService };
