import { ArticleList } from '@/components/sections/JournalSection'
import { BreadcrumbStructuredData } from '@/components/seo/structured-data'
import { SectionHeading } from '@/components/ui/section-heading'
import { getArticles } from '@/lib/content/journal'
import type { LocalizedProps } from '@/lib/i18n'

export default function JournalPage({ locale }: LocalizedProps) {
  const th = locale === 'th'
  const title = th ? 'บันทึกนักพัฒนา' : 'Engineering journal'
  return (
    <div className="container-premium section-padding">
      <BreadcrumbStructuredData locale={locale} path="/journal" name={title} />
      <SectionHeading as="h1" label={th ? 'บทความ' : 'Writing'} title={title}>
        {th ? 'บันทึกจากงานพัฒนาเว็บ ปัญหาที่ผมเจอ วิธีที่ลองแก้ และสิ่งที่วัดได้หลังลงมือทำ' :
          'Notes from building for the web. Each entry starts with a problem, walks through a change and shows how I checked the result.'}
      </SectionHeading>
      <h2 className="sr-only">{th ? 'บทความทั้งหมด' : 'All entries'}</h2>
      <ArticleList articles={getArticles(locale)} locale={locale} />
    </div>
  )
}
