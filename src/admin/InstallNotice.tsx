import { EllipsisVertical, Share, X } from 'lucide-react'
import { useState } from 'react'
import { useAdminInstall } from './useAdminInstall'

const CLOSED_KEY = 'admin-install-notice-closed'

// iPads report themselves as Macs, hence the touch check.
const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

/**
 * A notice at the bottom of the screen on phones and tablets, offering to put the admin on
 * the home screen. It comes back on each visit until the admin has been installed; the
 * close button only puts it away for the current visit.
 */
export function InstallNotice() {
  const { installed, canInstall, install } = useAdminInstall()
  const [closed, setClosed] = useState(() => sessionStorage.getItem(CLOSED_KEY) === '1')
  const [steps, setSteps] = useState(false)
  const [ios] = useState(isIos)

  if (installed || closed) return null

  const close = () => {
    sessionStorage.setItem(CLOSED_KEY, '1')
    setClosed(true)
  }

  // Shown when the browser cannot be asked to install: straight away on iPhone, after a tap elsewhere.
  const showSteps = ios || (steps && !canInstall)

  return (
    <aside
      aria-label="Install the admin as an app"
      className="install-bar glass fixed inset-x-3 bottom-3 z-20 rounded-2xl bg-surface/95 p-3 lg:hidden"
    >
      <div className="flex items-center gap-3">
        <img src="/icon-192.png" alt="" width={44} height={44} className="size-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1 leading-snug">
          <p className="font-display text-lg font-semibold leading-tight">Install the admin</p>
          <p className="text-[0.9rem] text-muted">Open it from your home screen in one tap.</p>
        </div>
        {!ios && (
          <button
            type="button"
            className="btn btn-primary shrink-0 cursor-pointer px-4"
            onClick={() => {
              if (canInstall) void install()
              else setSteps(true)
            }}
          >
            Install
          </button>
        )}
        <button
          type="button"
          onClick={close}
          aria-label="Not now"
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-muted hover:bg-white/10 hover:text-fg"
        >
          <X size={20} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      {showSteps && (
        <p role="status" className="mt-3 border-t border-line pt-3 text-[0.95rem] leading-snug text-muted">
          {ios ? (
            <>
              Tap <Share size={15} strokeWidth={2} aria-label="Share" className="inline align-[-2px] text-fg" />, then{' '}
              <span className="text-fg">Add to Home Screen</span>.
            </>
          ) : (
            <>
              Tap <EllipsisVertical size={15} strokeWidth={2} aria-label="the three dots" className="inline align-[-2px] text-fg" /> at
              the top of the browser, then <span className="text-fg">Add to Home screen</span> or{' '}
              <span className="text-fg">Install app</span>.
            </>
          )}
        </p>
      )}
    </aside>
  )
}
