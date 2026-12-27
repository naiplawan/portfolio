import { describe, it, expect, vi } from 'vitest';
import { applyProjectOverrides } from '../projects-data';
import type { Project } from '../../types/types';

vi.mock('@/lib/content', () => ({
  SITE: { github: 'https://github.com/owner/' },
  ARCHIVE_TH: { items: [
    { repo: 'demo', description: 'แอปตัวอย่าง' },
    { repo: 'source-only', description: 'คำอธิบายจากผู้เขียน' },
  ] },
  PROJECT_OVERRIDES: { items: [
    { repo: 'demo', title: 'Demo app', description: 'An edited description', liveUrl: { discriminant: 'replace', value: 'https://demo.example.org' } },
    { repo: 'retired', liveUrl: { discriminant: 'remove' } },
    { repo: 'other', title: 'Updated title', liveUrl: { discriminant: 'keep' } },
    { repo: 'study', title: 'Lower priority', liveUrl: { discriminant: 'keep' } },
  ] },
}));

vi.mock('../featured-projects', () => ({
  getCuratedProjects: () => [
    { id: 9, title: 'Case study', githubUrl: 'https://github.com/owner/study', liveUrl: 'https://study.example.org' },
    { id: 10, title: 'Source only', githubUrl: 'https://github.com/owner/source' },
  ],
}));

const project = (name: string, extra: Partial<Project> = {}): Project => ({
  id: 1,
  title: name,
  description: 'A TypeScript project on GitHub',
  problemStatement: 'A TypeScript project on GitHub',
  solution: 'Built with TypeScript',
  image: '',
  technologies: ['TypeScript'],
  githubUrl: `https://github.com/owner/${name}`,
  category: 'other',
  status: 'live',
  featured: false,
  completedYear: 2026,
  ...extra,
});

describe('project corrections', () => {
  it('applies an edited title, description and deployment', () => {
    const [result] = applyProjectOverrides([project('demo')]);
    expect(result.title).toBe('Demo app');
    expect(result.liveUrl).toBe('https://demo.example.org');
    expect(result.description).toBe('An edited description');
    expect(result.problemStatement).toBe(result.description);
  });

  it('removes stale homepages and preserves verified ones as directed', () => {
    const liveUrl = 'https://example.org';
    const [retired, other, source] = applyProjectOverrides([
      project('retired', { liveUrl }), project('other', { liveUrl }), project('source', { liveUrl }),
    ]);
    expect(retired).not.toHaveProperty('liveUrl');
    expect(other).toMatchObject({ title: 'Updated title', liveUrl });
    expect(source).not.toHaveProperty('liveUrl');
  });

  it('prefers curated content and preserves GitHub identity across casing and trailing slashes', () => {
    const original = project('Study/');
    const [result] = applyProjectOverrides([original]);
    expect(result).toMatchObject({
      title: 'Case study', liveUrl: 'https://study.example.org', id: original.id, githubUrl: original.githubUrl,
    });
  });

  it.each(['study', 'demo', 'unlisted'])('never overwrites a different owner’s %s repository', (name) => {
    const original = project(name, { githubUrl: `https://github.com/another/${name}` });
    expect(applyProjectOverrides([original])[0]).toBe(original);
  });

  it('leaves other projects untouched', () => {
    const original = project('unlisted');
    expect(applyProjectOverrides([original])[0]).toBe(original);
  });

  it('localizes only the matching owner and preserves verified links and metadata', () => {
    const liveUrl = 'https://example.org';
    const original = project('Source-Only/', { liveUrl });
    const other = project('demo', { githubUrl: 'https://github.com/different/demo' });
    const [translated, edited, untouched] = applyProjectOverrides([original, project('demo'), other], 'th');
    expect(translated).toMatchObject({ description: 'คำอธิบายจากผู้เขียน', liveUrl, id: original.id });
    expect(edited).toMatchObject({ description: 'แอปตัวอย่าง', liveUrl: 'https://demo.example.org' });
    expect(untouched).toBe(other);
    expect(applyProjectOverrides([original])[0]).toBe(original);
  });
});
