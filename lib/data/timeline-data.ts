import { TIMELINE } from '@/lib/content'
import { langTag, type Locale } from '@/lib/i18n'

export type TimelineItem = Omit<(typeof TIMELINE.items)[number], 'th'>

function entries(locale: Locale, data = TIMELINE): TimelineItem[] {
  return data.items.map(({ th, ...entry }) => {
    if (locale === 'en') return entry
    return {
      ...entry,
      title: th.title,
      location: entry.location === 'Bangkok, Thailand' ? 'กรุงเทพฯ ประเทศไทย' : entry.location,
      description: th.description,
      highlights: th.highlights,
      commit: { ...entry.commit, message: th.commitMessage },
    }
  })
}

export const timelineData = entries('en')

export function getTimelineByType(type?: TimelineItem['type']): TimelineItem[] {
  return type ? timelineData.filter(item => item.type === type) : timelineData
}

export function getTimelineSorted(locale: Locale = 'en', data = TIMELINE): TimelineItem[] {
  return entries(locale, data).sort((a, b) => b.date.localeCompare(a.date))
}

export function formatTimelinePeriod(item: { date: string; endDate?: string }, locale: Locale = 'en'): string {
  const format = (date: string) => new Date(date).toLocaleDateString(langTag[locale], {
    year: 'numeric', month: 'short', calendar: 'gregory', timeZone: 'UTC',
  })
  const present = locale === 'th' ? 'ปัจจุบัน' : 'Present'
  return `${format(item.date)} – ${item.endDate ? format(item.endDate) : present}`
}
