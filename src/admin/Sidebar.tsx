import { Award, Download, ExternalLink, FolderKanban, Layers, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Logo } from '../components/Logo'
import { useInstallPrompt } from '../hooks/useInstallPrompt'

export type Section = 'projects' | 'skills' | 'certifications'

const sections = [
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'skills', label: 'Skills', icon: Layers },
  { id: 'certifications', label: 'Certifications', icon: Award },
] as const

const COLLAPSED_KEY = 'admin-sidebar-collapsed'

interface Props {
  section: Section
  onSelect: (section: Section) => void
  /** How many of each the site has, shown beside its name. */
  counts: Record<Section, number>
  onSignOut: () => void
}

// One row of the menu. Wide: icon, name, and whatever follows. Narrow rail: the icon alone, centred.
const row =
  'relative flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 font-display text-xl font-semibold transition-colors duration-200'
const quiet = 'text-fg/80 hover:bg-white/8 hover:text-fg'

/**
 * The admin's menu. On wide screens it stands at the left edge and folds down to a rail
 * of icons; the choice is remembered. On phones and tablets it slides in over the page
 * from a menu button in the top bar.
 */
export function Sidebar({ section, onSelect, counts, onSignOut }: Props) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1')
  const [open, setOpen] = useState(false)
  const current = sections.find((item) => item.id === section)!
  // Chrome on Android and computers can install in one tap. Other browsers cannot be asked,
  // so there the same button shows where the option is in the browser's own menu.
  const { canInstall, install } = useInstallPrompt()
  const [installHelp, setInstallHelp] = useState(false)
  // Already opened from its home-screen icon: nothing left to install.
  const [installed] = useState(
    () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
  )

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const toggle = () => {
    setCollapsed((value) => {
      localStorage.setItem(COLLAPSED_KEY, value ? '0' : '1')
      return !value
    })
  }

  // Text beside an icon: always shown in the slide-in menu, hidden on the folded rail.
  const text = collapsed ? 'lg:hidden' : ''
  const centred = collapsed ? 'lg:justify-center lg:px-0' : ''
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose

  return (
    <>
      {/* Phones and tablets: a top bar that names the current section and opens the menu */}
      <div className="glass sticky top-0 z-30 flex h-[4.5rem] items-center justify-between gap-4 border-x-0! border-t-0! px-5 sm:px-8 lg:hidden">
        <p className="flex items-center gap-3 font-display text-2xl font-bold">
          <Logo size={34} />
          {current.label}
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="admin-menu"
          aria-label="Open menu"
          className="grid size-11 cursor-pointer place-items-center rounded-xl border border-line bg-white/5"
        >
          <Menu size={22} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {/* Dims the page behind the slide-in menu; a tap on it closes the menu */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-30 bg-black/60 transition-opacity duration-300 motion-reduce:transition-none lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        id="admin-menu"
        aria-label="Admin menu"
        className={`glass fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col rounded-none border-y-0! border-l-0! transition-[translate,width,visibility] duration-300 ease-out motion-reduce:transition-none lg:sticky lg:top-0 lg:h-dvh lg:shrink-0 lg:translate-x-0 ${
          open ? 'translate-x-0' : 'max-lg:invisible -translate-x-full'
        } ${collapsed ? 'lg:w-[4.5rem]' : 'lg:w-64'}`}
      >
        <div className={`flex h-[4.5rem] shrink-0 items-center justify-between gap-3 border-b border-line px-4 ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}>
          <p className="flex items-center gap-3 font-display text-2xl font-bold whitespace-nowrap">
            <Logo size={34} />
            <span className={text}>Site admin</span>
          </p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="grid size-11 cursor-pointer place-items-center rounded-xl border border-line bg-white/5 lg:hidden"
          >
            <X size={22} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="What to edit" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="grid gap-1">
            {sections.map((item) => {
              const active = item.id === section
              const Icon = item.icon
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    aria-label={`${item.label}, ${counts[item.id]}`}
                    title={collapsed ? item.label : undefined}
                    onClick={() => {
                      onSelect(item.id)
                      setOpen(false)
                    }}
                    className={`${row} ${centred} ${active ? 'bg-white/8 text-fg' : quiet}`}
                  >
                    {/* The same ember mark the site's header draws under the current link, stood on end */}
                    {active && <span aria-hidden="true" className="absolute -left-3 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r-full bg-ember" />}
                    <Icon size={21} strokeWidth={1.9} aria-hidden="true" className={`shrink-0 ${active ? 'text-ember' : ''}`} />
                    <span className={`whitespace-nowrap ${text}`}>{item.label}</span>
                    <span className={`ml-auto font-sans text-[0.95rem] font-normal tabular-nums ${active ? 'text-fg' : 'text-muted'} ${text}`}>
                      {counts[item.id]}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="grid shrink-0 gap-1 border-t border-line px-3 py-3">
          <a href="/" title={collapsed ? 'View site' : undefined} aria-label="View site" className={`${row} ${centred} ${quiet}`}>
            <ExternalLink size={20} strokeWidth={1.9} aria-hidden="true" className="shrink-0" />
            <span className={`whitespace-nowrap ${text}`}>View site</span>
          </a>
          {!installed && (
            <>
              {installHelp && !canInstall && (
                <div className={`mb-1 rounded-xl border border-line bg-white/5 px-3.5 py-3 text-[0.95rem] leading-snug ${text}`}>
                  <p className="font-semibold">Put the admin on your home screen</p>
                  <p className="mt-2 text-muted">
                    <span className="font-semibold text-fg">Android:</span> open the browser menu (the three dots) and tap
                    “Add to Home screen” or “Install app”.
                  </p>
                  <p className="mt-2 text-muted">
                    <span className="font-semibold text-fg">iPhone:</span> tap the share button, then “Add to Home Screen”.
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (canInstall) return void install()
                  // The steps need room to be read, so open the menu out if it is folded.
                  if (collapsed) toggle()
                  setInstallHelp((value) => !value)
                }}
                aria-expanded={canInstall ? undefined : installHelp}
                title={collapsed ? 'Install as an app' : undefined}
                aria-label="Install as an app"
                className={`${row} ${centred} ${quiet}`}
              >
                <Download size={20} strokeWidth={1.9} aria-hidden="true" className="shrink-0" />
                <span className={`whitespace-nowrap ${text}`}>Install as an app</span>
              </button>
            </>
          )}
          <button type="button" onClick={onSignOut} title={collapsed ? 'Sign out' : undefined} aria-label="Sign out" className={`${row} ${centred} ${quiet}`}>
            <LogOut size={20} strokeWidth={1.9} aria-hidden="true" className="shrink-0" />
            <span className={`whitespace-nowrap ${text}`}>Sign out</span>
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-controls="admin-menu"
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
            title={collapsed ? 'Expand menu' : undefined}
            className={`${row} ${centred} ${quiet} max-lg:hidden`}
          >
            <CollapseIcon size={20} strokeWidth={1.9} aria-hidden="true" className="shrink-0" />
            <span className={`whitespace-nowrap ${text}`}>Collapse</span>
          </button>
        </div>
      </aside>
    </>
  )
}
