// A very small router: three pages do not need a routing library in every visitor's download.
import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react'

import { PathContext } from './path'

// "/projects/" and "/projects" are the same page.
const clean = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/')

const CHANGE = 'site:navigate'

/** `path` is given when rendering on the server; in the browser the address bar decides. */
export function Router({ path, children }: { path?: string; children: ReactNode }) {
  const [current, setCurrent] = useState(() => clean(path ?? window.location.pathname))

  useEffect(() => {
    const update = () => setCurrent(clean(window.location.pathname))
    window.addEventListener('popstate', update)
    window.addEventListener(CHANGE, update)
    return () => {
      window.removeEventListener('popstate', update)
      window.removeEventListener(CHANGE, update)
    }
  }, [])

  return <PathContext value={current}>{children}</PathContext>
}

/** A link to another page of this site that swaps the page without reloading it. */
export function Link({ to, onClick, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const go = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    // Leave new-tab clicks and the like to the browser.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    window.history.pushState(null, '', to)
    window.dispatchEvent(new Event(CHANGE))
    // A new page starts at its top, the way a full page load would. Back and forward keep their place.
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  return <a href={to} onClick={go} {...rest} />
}
