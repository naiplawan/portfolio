import Prism from 'prismjs'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-yaml'
import 'prismjs/components/prism-bash'
import type { Locale } from '@/lib/i18n'
import { languages } from '@/lib/journal/model'
import { CopyButton } from './ReaderTools'

function render(token: Prism.TokenStream, key = 0): React.ReactNode {
  if (typeof token === 'string') return token
  if (Array.isArray(token)) return token.map(render)
  return <span className={'j-token ' + token.type} key={key}>{render(token.content)}</span>
}

export function Snippet({ code, language, slug, locale }: {
  code: string; language: keyof typeof languages; slug: string; locale: Locale
}) {
  return <div className="j-code">
    <div><span>{languages[language]}</span><CopyButton text={code} locale={locale} slug={slug} /></div>
    <pre tabIndex={0} aria-label={languages[language]}><code>{render(Prism.tokenize(code, Prism.languages[language]))}</code></pre>
  </div>
}
