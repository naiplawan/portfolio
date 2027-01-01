import { useEffect, useState } from 'react'
import Image from 'next/image'
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Files,
  FilePenLine,
  Globe,
  Inbox,
  Plus,
  ScanSearch,
} from 'lucide-react'
import { Illustration } from '@/components/journal/Illustration'
import type { Catalog, RecordItem, SavedDraft } from '@/lib/studio/catalog'
import type { Lead } from '@/lib/studio/control'
import { studioAction } from '@/lib/studio/client'
import { localPath, type Locale } from '@/lib/i18n'
import type { SeoPage } from '@/lib/studio/seo-score'
import { useDirectory } from './useSeo'
import type { View } from './navigationState'

type Props = {
  catalog: Catalog
  articles: RecordItem[]
  go: (view: View) => void
  edit: (item: RecordItem) => void
  resume: (item: SavedDraft) => void
  create: () => void
  drafts: () => void
  repair: (page: SeoPage, lang: Locale) => void
}

const date = (stamp: string) =>
  new Date(stamp).toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Bangkok',
  })

export function Dashboard({ catalog, articles, go, edit, resume, create, drafts, repair }: Props) {
  const { pages, error, reload } = useDirectory()
  const [leads, setLeads] = useState<number | null>()
  useEffect(() => {
    let cancelled = false
    studioAction<Lead[]>({ action: 'inbox' })
      .then((rows) => {
        if (!cancelled) setLeads(rows.filter((i) => i.status === 'new').length)
      })
      .catch(() => {
        if (!cancelled) setLeads(null)
      })
    return () => {
      cancelled = true
    }
  }, [])
  const queue = catalog.drafts.filter((d) => d.at)
  const recent = [...catalog.drafts, ...articles.filter((a) => !catalog.drafts.some((d) => d.base === a.revision))]
    .sort((a, b) => ('saved' in b ? b.saved : b.changed).localeCompare('saved' in a ? a.saved : a.changed))
    .slice(0, 5)
  const scores = (pages?.rows ?? []).flatMap((page) =>
    (['th', 'en'] as const).map((lang) => ({ page, lang, ...page.scores[lang] })),
  )
  const improvements = scores.filter((x) => x.issues.length).sort((a, b) => a.score - b.score)
  const mean = scores.length ? Math.round(scores.reduce((sum, r) => sum + r.score, 0) / scores.length) : 0
  const metrics = [
    [Files, 'บทความเผยแพร่', articles.length, () => go('posts')],
    [FilePenLine, 'ฉบับร่าง', catalog.drafts.length, drafts],
    [CalendarClock, 'รอเผยแพร่', queue.length, () => go('queue')],
    [Inbox, 'ลูกค้าใหม่', leads === null ? 'โหลดไม่ได้' : (leads ?? '…'), () => go('customers')],
  ] as const
  return (
    <div className="desk-dashboard">
      <section className="desk-hero">
        <div className="desk-hero-art" aria-hidden>
          <Image src="/assets/lab/lab-dark.webp" alt="" fill sizes="(max-width: 670px) 42vw, 420px"
            className="object-contain" loading="eager" fetchPriority="high" />
        </div>
        <div>
          <p>
            {new Date().toLocaleDateString('th-TH', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              timeZone: 'Asia/Bangkok',
            })}
          </p>
          <h1>ภาพรวมเว็บไซต์</h1>
          <div className="st-actions">
            <button className="st-button st-primary" onClick={create}>
              <Plus size={18} />
              เขียนบทความ
            </button>
            <button className="st-button" onClick={() => go('site')}>
              <Globe size={16} />
              {catalog.site?.draft ? 'แก้ร่างเว็บไซต์ต่อ' : 'แก้ไขเว็บไซต์'}
            </button>
          </div>
        </div>
      </section>
      <div className="desk-metrics">
        {metrics.map(([Icon, title, n, click]) => (
          <button key={title} onClick={click}>
            <span>
              <Icon size={17} />
              {title}
            </span>
            <strong>{n}</strong>
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
      <div className="desk-grid">
        <section className="desk-box">
          <div className="st-between">
            <h2>บทความล่าสุด</h2>
            <button className="st-text" onClick={() => go('posts')}>
              ดูทั้งหมด <ArrowRight size={15} />
            </button>
          </div>
          {recent.map((item) => {
            const draft = 'saved' in item
            return (
              <button
                className="desk-recent"
                key={draft ? item.id : item.slug}
                onClick={() => (draft ? resume(item) : edit(item))}
              >
                <Illustration visual={item.entry.visual} />
                <span>
                  <b>{item.entry.th.title || item.entry.title || 'ยังไม่มีชื่อ'}</b>
                  <small>
                    {draft ? (item.at ? 'ตั้งเวลาไว้' : 'ร่าง') : 'เผยแพร่แล้ว'} ·{' '}
                    {date(draft ? item.saved : item.entry.updated || item.entry.date)}
                  </small>
                </span>
                <ChevronRight size={16} />
              </button>
            )
          })}
          {!recent.length && <p className="st-blank">ยังไม่มีบทความ</p>}
        </section>
        <section className="desk-box">
          <div className="st-between">
            <h2>คะแนน SEO</h2>
            <button className="st-text" onClick={() => go('seo')}>
              ดูทุกหน้า <ArrowRight size={15} />
            </button>
          </div>
          {error ? (
            <button className="st-text" onClick={reload}>
              โหลดคะแนนอีกครั้ง
            </button>
          ) : !pages ? (
            <p role="status">กำลังตรวจคะแนน…</p>
          ) : (
            <>
              <div className="desk-health">
                <div
                  className="desk-ring"
                  style={{ background: 'conic-gradient(var(--leaf) ' + mean + '%, var(--mist) 0)' }}
                >
                  <strong>
                    {mean}
                    <small>/100</small>
                  </strong>
                </div>
                <div>
                  <b>เฉลี่ยทั้งสองภาษา</b>
                  <p>
                    {scores.length - improvements.length} จาก {scores.length} URL ผ่านครบ
                  </p>
                </div>
              </div>
              {improvements.length > 0 ? (
                <h3>แก้ไขตามลำดับคะแนน</h3>
              ) : (
                <p className="st-hint">ข้อความทุกหน้าผ่านเกณฑ์ครบแล้ว</p>
              )}
              {improvements.slice(0, 4).map(({ page, lang, issues, score }) => (
                <button className="desk-fix" key={lang + page.path} onClick={() => repair(page, lang)}>
                  <b>{score}</b>
                  <span>
                    {localPath(lang, page.path)}
                    <small>{issues[0].label}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))}
              <button className="st-text" onClick={() => go('reports')}>
                <ScanSearch size={16} />
                ตรวจลิงก์และดูประวัติ
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
