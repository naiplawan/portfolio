import { langTag, type Locale } from '@/lib/i18n'

export const categories = {
  engineering: { en: 'Engineering', th: 'พัฒนาเว็บ' },
  business: { en: 'For business', th: 'เว็บสำหรับธุรกิจ' },
  notes: { en: 'Field notes', th: 'ประสบการณ์' },
} as const
export const visuals = {
  lab: '3D lab', dna: 'DNA', terminal: 'Computer', window: 'Browser',
  budget: 'Calculator', stack: 'Blocks', chart: 'Chart', globe: 'Globe', bio: 'Microscope', build: 'Pipeline',
} as const
export const demos = {
  none: 'None', lab: '3D lab', pixel: 'SVG writes', budget: 'Website budget',
  cafe: 'Café calculator', locale: 'Language URLs',
} as const
export const languages = { typescript: 'TypeScript', javascript: 'JavaScript', css: 'CSS', markup: 'HTML', yaml: 'YAML', bash: 'Shell' } as const
export const articleSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function articleDate(date: string, locale: Locale) {
  return new Date(date).toLocaleDateString(langTag[locale], {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', calendar: 'gregory',
  })
}
