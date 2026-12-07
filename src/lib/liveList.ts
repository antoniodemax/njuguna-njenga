import { useEffect, useSyncExternalStore } from 'react'
import { databaseConnected } from './projects'

/**
 * A list that starts from the copy saved into the build and is then replaced by the
 * live one from the database. The saved copy is what the prerendered HTML was made
 * from, so pages start from it and stay in step with that HTML.
 */
export function createLiveList<T>(label: string, snapshot: T[], load: () => Promise<T[]>) {
  let current = snapshot
  let requested = false
  const listeners = new Set<() => void>()

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  /** Fetches the live list and hands it to every component that is showing it. */
  async function refresh() {
    if (!databaseConnected) return
    try {
      const fresh = await load()
      if (JSON.stringify(fresh) === JSON.stringify(current)) return
      current = fresh
      for (const listener of listeners) listener()
    } catch (error) {
      // Offline, or the database is unreachable: the saved list stays on screen.
      console.warn(`Could not refresh ${label}, showing the saved list:`, error)
    }
  }

  function useList(): T[] {
    const list = useSyncExternalStore(
      subscribe,
      () => current,
      () => snapshot,
    )
    useEffect(() => {
      if (requested) return
      requested = true
      // Wait until the browser is idle, so this never competes with drawing the page.
      if ('requestIdleCallback' in window) window.requestIdleCallback(() => void refresh(), { timeout: 2000 })
      else setTimeout(() => void refresh(), 200)
    }, [])
    return list
  }

  return { useList, refresh }
}
