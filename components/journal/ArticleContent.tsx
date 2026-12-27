import Link from 'next/link'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { PixelSprite } from '@/components/pixel/PixelSprite'
import { AVATAR } from '@/components/pixel/sprites'
import { PROFESSIONAL_INFO } from '@/lib/constants'
import { localPath, type Locale } from '@/lib/i18n'
import { articleDate, categories, type Article } from '@/lib/journal/model'
import { Experiment } from './Experiment'
import { Illustration } from './Illustration'
import { ReaderTools } from './ReaderTools'
import { Snippet } from './Snippet'

export function ArticleContent({ post, locale, preview = false }: { post: Article; locale: Locale; preview?: boolean }) {
  const th = locale === 'th'
  const index = localPath(locale, '/journal')
  const answer = th ? 'สรุปสั้น ๆ' : 'Short answer'
  const example = th ? 'ลองด้วยตัวเอง' : 'Try it yourself'
  const sources = th ? 'อ้างอิงและอ่านเพิ่มเติม' : 'Sources and further reading'
  const headings = [
    { id: 'answer', label: answer },
    ...post.sections.map((s, i) => ({ id: 'part-' + (i + 1), label: s.heading })),
    ...(post.demo === 'none' ? [] : [{ id: 'example', label: example }]),
    ...(post.links.length ? [{ id: 'sources', label: sources }] : []),
  ]
  return <>
    {!preview && <Link className="j-back" href={index}><ArrowLeft size={16} />{th ? 'บทความทั้งหมด' : 'All articles'}</Link>}
    <header className="j-mast">
      <div>
        <div className="j-meta">
          <span>{categories[post.category][locale]}</span>
          <span>{post.topic}</span>
          <span>{post.minutes} {th ? 'นาที' : 'min read'}</span>
        </div>
        <h1>{post.title || (th ? 'ยังไม่ได้ตั้งชื่อ' : 'Untitled draft')}</h1>
        <p>{post.summary}</p>
        <div className="j-byline">
          <Link href={localPath(locale, '/about')}>{PROFESSIONAL_INFO.name}</Link>
          <time dateTime={post.date}>{articleDate(post.date, locale)}</time>
          {post.updated && <time dateTime={post.updated}>{th ? 'แก้ไข ' : 'Updated '}{articleDate(post.updated, locale)}</time>}
        </div>
      </div>
      <Illustration visual={post.visual} />
    </header>
    <div className={preview ? 'j-preview' : 'j-layout'}>
      {!preview && <ReaderTools headings={headings} locale={locale} slug={post.slug} />}
      <div className="j-prose" id="reading">
        <section className="j-answer" id="answer">
          <h2>{answer}</h2>
          <p>{post.answer}</p>
        </section>
        {post.measurement && <figure>
          <strong>{post.measurement}</strong>
          <figcaption>{post.caption}</figcaption>
        </figure>}
        {post.sections.map(({ heading, body, language, code }, i) => (
          <section id={'part-' + (i + 1)} key={i}>
            <h2>{heading}</h2>
            {body.split(/\n\s*\n/).map((paragraph, j) => <p key={j}>{paragraph}</p>)}
            {code && <Snippet slug={post.slug} locale={locale} code={code} language={language} />}
          </section>
        ))}
        {post.demo !== 'none' && <section id="example">
          <h2>{example}</h2>
          <Experiment locale={locale} slug={post.slug} demo={post.demo} />
        </section>}
        {post.links.length > 0 && <section id="sources">
          <h2>{sources}</h2>
          <ul>{post.links.map(({ href, label }, i) =>
            <li key={i}><a className="ed-link" href={localPath(locale, href)}>{label}<ArrowUpRight size={16} /></a></li>)}</ul>
        </section>}
        <div className="j-tags">
          {Array.from(new Set(post.tags.filter(Boolean))).map(tag =>
            <Link prefetch={false} key={tag} href={index + '?tag=' + encodeURIComponent(tag)}>#{tag}</Link>)}
        </div>
        <div className="j-author">
          <PixelSprite sprite={[...AVATAR.head, ...AVATAR.laptop, ...AVATAR.legs]} width={60} height={72} />
          <div>
            <h2>{PROFESSIONAL_INFO.name}</h2>
            <p>{th ? 'จากนักชีววิทยาสู่ Frontend Developer ในกรุงเทพฯ ผมเขียนเรื่องการออกแบบเว็บจากงานที่ลงมือทำ' :
              'Biology graduate and frontend developer in Bangkok. I write about the web interfaces I build and how I test them.'}</p>
            <div className="flex flex-wrap gap-x-5">
              <Link className="ed-link" href={localPath(locale, '/about')}>{th ? 'รู้จักผม' : 'About me'}</Link>
              <Link className="ed-link" data-journal-contact href={localPath(locale, '/contact')}>{th ? 'คุยเรื่องโปรเจกต์' : 'Discuss a project'}</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  </>
}
