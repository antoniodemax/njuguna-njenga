// First step of `npm run build`: copies the projects, skills and certifications from the
// database into the snapshot files in src/content/, so the prerendered pages and the
// offline copy carry the current lists. The build never fails here: with no database,
// or one that cannot be reached, the snapshots already in the repository are used instead.
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { COLUMNS, loadEnv, root, snapshotPath } from './env.mjs'

const content = path.join(root, 'src', 'content')
const lists = [
  { label: 'Projects', table: 'projects', columns: COLUMNS, file: snapshotPath },
  { label: 'Skills', table: 'skill_groups', columns: 'id,name,items,position', file: path.join(content, 'skills.snapshot.json') },
  {
    label: 'Certifications',
    table: 'certifications',
    columns: 'id,group_name,name,issuer,year,in_progress,position',
    file: path.join(content, 'certifications.snapshot.json'),
  },
]

const { supabaseUrl, anonKey } = await loadEnv()

if (!supabaseUrl || !anonKey) {
  console.log('Content: no database configured, using the saved snapshots.')
} else {
  for (const { label, table, columns, file } of lists) {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/${table}?select=${columns}&order=position.asc,name.asc`, {
        headers: { apikey: anonKey },
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) throw new Error(`status ${response.status}: ${(await response.text()).slice(0, 200)}`)
      const rows = await response.json()
      if (!Array.isArray(rows)) throw new Error('unexpected response')
      if (rows.length === 0) {
        // An empty table almost always means the database has not been filled yet.
        console.warn(`${label}: the database has none, keeping the saved snapshot.`)
      } else {
        await writeFile(file, `${JSON.stringify(rows, null, 2)}\n`)
        console.log(`${label}: saved ${rows.length} from the database into the snapshot.`)
      }
    } catch (error) {
      console.warn(`${label}: could not read the database (${error.message}), using the saved snapshot.`)
    }
  }
}
