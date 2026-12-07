import snapshotRows from '../content/projects.snapshot.json'
import { createLiveList } from '../lib/liveList'
import { fetchProjects, fromRow, sortByPosition, type Project, type ProjectRow } from '../lib/projects'

// The list saved into the build; the live list replaces it a moment after the page loads.
export const snapshotProjects: Project[] = sortByPosition((snapshotRows as ProjectRow[]).map(fromRow))

const store = createLiveList('projects', snapshotProjects, () => fetchProjects())

/** Fetches the live list and hands it to every page that is showing projects. */
export const refreshProjects = store.refresh

/** Every project, in the owner's order. Starts from the saved snapshot, then updates from the database. */
export const useProjects = store.useList
