import { liveSite } from '@/lib/journal/live'
import { PROFESSIONAL_INFO, SITE_URL, SOCIAL_LINKS } from '@/lib/constants'
import { contentFor } from '@/lib/content'
import { servicePath } from '@/lib/content/services'
import { faqFor } from '@/lib/data/faq-data'
import { getProjectStories } from '@/lib/data/featured-projects'
import { getProjectArchive } from '@/lib/data/projects-data'
import { formatTimelinePeriod, getTimelineSorted } from '@/lib/data/timeline-data'
import { localPath, type Locale } from '@/lib/i18n'
import { liveArticles } from '@/lib/journal/live'

// Keep edited titles and repository descriptions inside their own Markdown list item.
const line = (text: string) => text.replace(/\s+/g, ' ').trim().replace(/[\\[\]<>]/g, '\\$&')
const link = (title: string, url: string) => '[' + line(title) + '](' + url.replaceAll('(', '%28').replaceAll(')', '%29') + ')'

export async function searchProfile(locale: Locale) {
  const site = await liveSite()
  const th = locale === 'th'
  const label = (en: string, thai: string) => th ? thai : en
  const url = (path: string) => SITE_URL + localPath(locale, path)
  const { seo } = contentFor(locale)
  const services = site?.[locale].services ?? contentFor(locale).services
  const [{ projects, source }, articles] = await Promise.all([getProjectArchive(locale, site), liveArticles(locale)])
  const experience = getTimelineSorted(locale, site?.timeline)
    .filter(entry => entry.type === 'education' || entry.type === 'work')
    .map(entry => {
      const kind = entry.type === 'education' ? label('Education', 'การศึกษา') :
        entry.endDate ? label('Previously', 'งานที่ผ่านมา') : label('Current role', 'งานปัจจุบัน')
      return '- ' + kind + ' — ' + line(entry.title) + label(' at ', ' ที่ ') + line(entry.organization) +
        ' (' + formatTimelinePeriod(entry, locale) + ')'
    })
  const stories = getProjectStories(locale, site)
  const archive = projects.filter(item => !stories.some(story => story.githubUrl === item.githubUrl))
  const text = [
    '# ' + PROFESSIONAL_INFO.name,
    '> ' + line(seo.personSummary),
    link(label('Website', 'เว็บไซต์'), url('/')) + ' · ' +
      link(th ? 'English' : 'ภาษาไทย', SITE_URL + (th ? '/llms.txt' : '/th/llms.txt')) + ' · ' +
      link('RSS', url('/journal/feed.xml')),
    '## ' + label('Profile', 'ประวัติ'),
    [
      ...experience,
      '- ' + label('Skills', 'ทักษะ') + ' — ' + seo.knowsAbout.map(line).join(', '),
      '- ' + link(label('Contact', 'ติดต่อ'), url('/contact')) + ' — ' + (site?.contact.email ?? SOCIAL_LINKS.email),
      '- ' + link('GitHub', SOCIAL_LINKS.github) + ' · ' + link('LinkedIn', site?.contact.linkedin ?? SOCIAL_LINKS.linkedin),
    ].join('\n'),
    '## ' + label('Pages', 'หน้าหลัก'),
    seo.pages.map(p => '- ' + link(p.title, url(p.path)) + ' — ' + line(p.description)).join('\n'),
    '## ' + label('Services', 'บริการ'),
    services.offers.map(s => '- ' + link(s.heading, SITE_URL + servicePath(s, locale)) + ' — ' + line(s.summary)).join('\n'),
    '## ' + label('Case studies', 'กรณีศึกษา'),
    stories.map(p => '- ' + link(p.title, url('/projects/' + p.slug)) + ' — ' + line(p.description) +
      ' (' + link(label('source', 'โค้ด'), p.githubUrl) + ')').join('\n'),
    '## ' + label('Journal', 'บทความ'),
    articles.map(a => {
      const path = '/journal/' + a.slug
      const other = SITE_URL + localPath(th ? 'en' : 'th', path)
      return '- ' + link(a.title, url(path)) + ' (' + (a.updated || a.date) + ') — ' +
        line(a.answer) + ' ' + link(th ? 'English' : 'ภาษาไทย', other)
    }).join('\n'),
    '## ' + label('Questions and answers', 'คำถามที่พบบ่อย'),
    (site?.[locale].faq ?? faqFor(locale)).map(({ question, answer }, i) =>
      '### ' + link(question, url('/') + '#faq-' + (i + 1)) + '\n\n' + line(answer)).join('\n\n'),
    source === 'github' ? '## ' + label('Other public projects', 'ผลงานสาธารณะอื่น ๆ') :
      '## ' + label('Selected projects (GitHub temporarily unavailable)', 'ผลงานที่คัดไว้ (ขณะนี้ติดต่อ GitHub ไม่ได้)'),
    archive.map(project => '- ' + link(project.title, project.githubUrl) + ' — ' + line(project.description) +
      (project.liveUrl ? ' · ' + link(label('demo', 'ตัวอย่าง'), project.liveUrl) : '')).join('\n'),
  ].filter(Boolean).join('\n\n')
  return new Response(text + '\n', {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Content-Language': locale },
  })
}
