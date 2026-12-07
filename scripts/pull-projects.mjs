// First step of `npm run build`: copies the projects from the database into
// src/content/projects.snapshot.json, so the prerendered pages and the offline copy
// carry the current list. The build never fails here: with no database, or one that
// cannot be reached, the snapshot already in the repository is used instead.
import { writeFile } from 'node:fs/promises'
import { COLUMNS, loadEnv, snapshotPath } from './env.mjs'

const { supabaseUrl, anonKey } = await loadEnv()

if (!supabaseUrl || !anonKey) {
  console.log('Projects: no database configured, using the saved snapshot.')
} else {
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/projects?select=${COLUMNS}&order=position.asc,name.asc`, {
      headers: { apikey: anonKey },
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) throw new Error(`status ${response.status}: ${(await response.text()).slice(0, 200)}`)
    const rows = await response.json()
    if (!Array.isArray(rows)) throw new Error('unexpected response')
    if (rows.length === 0) {
      // An empty table almost always means the database has not been filled yet.
      console.warn('Projects: the database has no projects, keeping the saved snapshot.')
    } else {
      await writeFile(snapshotPath, `${JSON.stringify(rows, null, 2)}\n`)
      console.log(`Projects: saved ${rows.length} from the database into the snapshot.`)
    }
  } catch (error) {
    console.warn(`Projects: could not read the database (${error.message}), using the saved snapshot.`)
  }
}
