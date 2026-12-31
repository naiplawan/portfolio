import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, ChevronRight, KeyRound, Layers, LogOut, Menu, Search, X } from 'lucide-react'
import { navigation, links, Leave, type Guard, type View } from './navigationState'
import { DarkModeToggle } from '@/components/ui/dark-mode-toggle'
import type { Catalog, RecordItem } from '@/lib/studio/catalog'

type Command = { title: string; keywords: string; run: () => void; group?: string }

function Palette({ commands, close }: { commands: Command[]; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, search] = useState('')
  const [index, select] = useState(0)
  const matches = commands.filter((c) =>
    (c.title + ' ' + c.keywords).toLowerCase().includes(query.trim().toLowerCase()),
  )
  const selected = Math.min(index, matches.length - 1)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    element.querySelector('input')?.focus()
    return () => element.close()
  }, [])
  useEffect(() => {
    dialog.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [selected, query])
  function choose(command: Command) {
    close()
    command.run()
  }
  return (
    <dialog
      className="desk-palette"
      aria-label="ค้นหาใน Studio"
      ref={dialog}
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div>
        <div className="desk-find">
          <Search size={20} />
          <input
            role="combobox"
            aria-expanded="true"
            aria-controls="desk-results"
            aria-label="ค้นหาเมนูและบทความ"
            aria-activedescendant={selected >= 0 ? 'option-' + selected : undefined}
            value={query}
            placeholder="ค้นหาเมนูหรือบทความ…"
            onChange={(e) => {
              search(e.target.value)
              select(0)
            }}
            onKeyDown={(e) => {
              if (!matches.length || e.nativeEvent.isComposing) return
              if (e.key === 'Enter') choose(matches[selected])
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                select((selected + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length)
              }
            }}
          />
          <button className="st-icon" onClick={close} aria-label="ปิดการค้นหา">
            <X size={18} />
          </button>
        </div>
        <div id="desk-results" role="listbox" aria-label="ผลการค้นหา">
          {matches.map((c, i) => (
            <button
              key={i}
              role="option"
              tabIndex={-1}
              id={'option-' + i}
              aria-selected={i === selected}
              onClick={() => choose(c)}
            >
              {c.title}
              <small>{c.group ?? 'เมนู'}</small>
            </button>
          ))}
        </div>
        {!matches.length && <p className="st-blank">ไม่พบรายการที่ตรงกัน</p>}
      </div>
    </dialog>
  )
}

type Props = {
  view: View
  catalog: Catalog
  guard: Guard
  busy: boolean
  editing: boolean
  go: (view: View) => void
  newPost: () => void
  edit: (item: RecordItem) => void
  account: () => void
  logout: () => void
  children: ReactNode
}

export function Navigation({
  view,
  catalog,
  guard,
  busy,
  editing,
  go,
  newPost,
  edit,
  account,
  logout,
  children,
}: Props) {
  const [expanded, expand] = useState(false)
  const [search, show] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== 'k' || !(e.metaKey || e.ctrlKey) || !root.current?.getClientRects().length) return
      e.preventDefault()
      if (search || !document.querySelector('dialog[open]')) show(!search)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [search])
  useEffect(() => {
    const side = root.current?.querySelector('nav')
    const item = side?.querySelector<HTMLElement>('[aria-current=page]')
    if (side && item && side.scrollWidth > side.clientWidth) side.scrollLeft = item.offsetLeft - 20
  }, [view])

  const commands: Command[] = [
    { title: 'เขียนบทความ', keywords: 'create new post', run: newPost },
    ...links.map((key) => ({ title: navigation[key][0], keywords: navigation[key][2], run: () => go(key) })),
    { title: 'เปลี่ยนรหัสผ่าน', keywords: 'password', run: account },
    ...catalog.articles
      .filter((item) => !item.trashed)
      .map((item) => ({
        title: item.entry.th.title || item.entry.title,
        keywords: item.slug + ' ' + item.entry.title,
        group: 'บทความ',
        run: () => edit(item),
      })),
  ]
  return (
    <Leave.Provider value={guard}>
      <div className="desk" ref={root}>
        <aside className="desk-sidebar" aria-label="เมนู Studio">
          <div className="desk-brand">
            <Layers size={23} /> Studio
          </div>
          <nav
            id="studio-nav"
            aria-label="เมนูหลัก"
            className={expanded ? 'expanded' : undefined}
            onClick={() => expand(false)}
          >
            {links.map((key) => {
              const [title, Icon] = navigation[key]
              return (
                <button
                  key={key}
                  disabled={busy}
                  aria-current={view === key ? 'page' : undefined}
                  onClick={() => go(key)}
                >
                  <Icon size={18} />
                  {editing && key === 'seo' ? 'รายการหน้า SEO' : title}
                </button>
              )
            })}
            <div className="desk-account">
              <button disabled={busy} onClick={account}>
                <KeyRound size={17} />
                เปลี่ยนรหัสผ่าน
              </button>
              <button disabled={busy} onClick={logout}>
                <LogOut size={17} />
                ออกจากระบบ
              </button>
            </div>
          </nav>
        </aside>
        <div className="desk-content">
          <header className="desk-bar">
            <div className="desk-crumb">
              <Layers size={18} /> Studio <ChevronRight size={14} />
              <b>{navigation[view][0]}</b>
            </div>
            <div className="st-actions">
              <button
                className="desk-menu st-icon"
                aria-label="เมนูทั้งหมด"
                aria-expanded={expanded}
                aria-controls="studio-nav"
                onClick={() => expand(!expanded)}
              >
                {expanded ? <X size={19} /> : <Menu size={19} />}
              </button>
              <button className="desk-search" aria-keyshortcuts="Control+k Meta+k" onClick={() => show(true)}>
                <Search size={16} />
                <span>ค้นหา</span> <kbd>Ctrl K</kbd>
              </button>
              <a href="/th" target="_blank" rel="noreferrer" className="st-open" aria-label="ดูเว็บไซต์">
                <span>ดูเว็บไซต์</span>
                <ArrowUpRight size={16} />
              </a>
              <DarkModeToggle locale="th" />
            </div>
          </header>
          <div className="desk-main">{children}</div>
        </div>
        {search && <Palette commands={commands} close={() => show(false)} />}
      </div>
    </Leave.Provider>
  )
}
