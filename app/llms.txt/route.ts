import { PROFESSIONAL_INFO, SITE_URL, SOCIAL_LINKS } from '@/lib/constants';
import { liveArticles } from '@/lib/journal/live'
import { getProjectStories } from '@/lib/data/featured-projects'
import { FAQ_ITEMS } from '@/lib/data/faq-data';
import { formatTimelinePeriod, getTimelineSorted } from '@/lib/data/timeline-data';
import { getProjectArchive } from '@/lib/data/projects-data';
import { KNOWS_ABOUT, PERSON_SUMMARY } from '@/lib/seo';

export const revalidate = 3600;

/**
 * llms.txt (https://llmstxt.org): a plain-Markdown brief for AI assistants and
 * answer engines, built from the same data the site renders.
 */
export async function GET() {
  const { projects, source } = await getProjectArchive();
  const experience = getTimelineSorted()
    .filter(({ type }) => type === 'education' || type === 'work')
    .map((entry) => {
      const label = entry.type === 'education' ? 'Education' : entry.endDate ? 'Previously' : 'Role';
      return `- ${label}: ${entry.title} at ${entry.organization} (${formatTimelinePeriod(entry)})`;
    });

  const body = `# ${PROFESSIONAL_INFO.name}

> ${PERSON_SUMMARY}

## Facts

${experience.join('\n')}
- Location: ${PROFESSIONAL_INFO.location}
- Skills: ${KNOWS_ABOUT.join(', ')}
- Availability: open to freelance projects and full-time roles
- Contact: ${SOCIAL_LINKS.email}

## Pages

- [ภาษาไทย](${SITE_URL}/th) — Thai versions of all public pages
- [Engineering journal](${SITE_URL}/journal) — frontend engineering, business websites and field notes
- [Home](${SITE_URL}/): overview, selected projects, skills and career
- [Projects](${SITE_URL}/projects): every public project with live demo and source links
- [About](${SITE_URL}/about): background from biology to software, full timeline
- [Services](${SITE_URL}/services): business websites, interactive web products and connected business tools
- [Book a call](${SITE_URL}/booking): meeting lengths and preparation
- [Contact](${SITE_URL}/contact): contact form, email and phone

## Case studies

${getProjectStories('en').map(p => `- [${p.title}](${SITE_URL}/projects/${p.slug}) — ${p.description}`).join('\n')}

## Journal

${(await liveArticles('en')).map(a => `- [${a.title}](${SITE_URL}/journal/${a.slug}) — ${a.summary} ([ภาษาไทย](${SITE_URL}/th/journal/${a.slug}))`).join('\n')}

## ${source === 'github' ? 'Projects' : 'Selected projects (GitHub temporarily unavailable)'}

${projects
  .map((project) => {
    const links = [project.liveUrl && `[live](${project.liveUrl})`, `[source](${project.githubUrl})`]
      .filter(Boolean)
      .join(' · ');
    const stack = project.technologies.length > 0 ? ` (${project.technologies.slice(0, 5).join(', ')})` : '';
    return `- ${project.title}${stack}: ${project.description} ${links}`;
  })
  .join('\n')}

## FAQ

${FAQ_ITEMS.map(({ question, answer }) => `### ${question}\n\n${answer}`).join('\n\n')}

## Profiles

- GitHub: ${SOCIAL_LINKS.github}
- LinkedIn: ${SOCIAL_LINKS.linkedin}
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
