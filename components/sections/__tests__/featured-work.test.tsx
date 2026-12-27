import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { readProjects } from '@/lib/content/projects';
import HomePage from '@/app/_views/HomePage';

vi.mock('@/lib/data/projects-data', () => ({
  getProjectArchive: () => Promise.reject(new Error('GitHub unavailable')),
}));

describe('homepage featured work', () => {
  it('renders curated case studies and local screenshots without depending on GitHub', async () => {
    const page = document.createElement('div');
    page.innerHTML = renderToStaticMarkup(await HomePage());
    const projects = page.querySelector('#projects');

    const studies = readProjects().filter((project) => project.showOnHome && project.caseStudy.discriminant);
    expect(Array.from(projects!.querySelectorAll('h3'), (heading) => heading.textContent))
      .toEqual(studies.map((study) => study.title));
    expect(Array.from(projects!.querySelectorAll('li[id]'), (row) => row.id))
      .toEqual(studies.map((study) => `project-${study.slug}`));
    const images = projects!.querySelectorAll('img');
    expect(images).toHaveLength(studies.length);
    for (const image of images) {
      expect(image.alt).not.toBe('');
      expect(image.getAttribute('width')).toBeTruthy();
      expect(image.getAttribute('height')).toBeTruthy();
    }
    expect(projects!.querySelector('a[href="/projects"]')).not.toBeNull();
  });
});
