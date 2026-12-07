import { useEffect, useSyncExternalStore } from 'react'
import snapshotRows from '../content/projects.snapshot.json'
import { databaseConnected, fetchProjects, fromRow, sortByPosition, type Project, type ProjectRow } from '../lib/projects'

// The list saved into the build. It is what the prerendered HTML was made from, so the
// page starts from it and stays in step with that HTML; the live list replaces it a moment later.
export const snapshotProjects: Project[] = sortByPosition((snapshotRows as ProjectRow[]).map(fromRow))

let current = snapshotProjects
let requested = false
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Fetches the live list and hands it to every page that is showing projects. */
export async function refreshProjects() {
  if (!databaseConnected) return
  try {
    const fresh = await fetchProjects()
    if (JSON.stringify(fresh) === JSON.stringify(current)) return
    current = fresh
    for (const listener of listeners) listener()
  } catch (error) {
    // Offline, or the database is unreachable: the saved list stays on screen.
    console.warn('Could not refresh projects, showing the saved list:', error)
  }
}

/** Every project, in the owner's order. Starts from the saved snapshot, then updates from the database. */
export function useProjects(): Project[] {
  const projects = useSyncExternalStore(
    subscribe,
    () => current,
    () => snapshotProjects,
  )

  useEffect(() => {
    if (requested) return
    requested = true
    void refreshProjects()
  }, [])

  return projects
}
