// One-off: fills an empty database with the projects in src/content/projects.snapshot.json
// and uploads their screenshots from public/shots/ to storage.
//
//   node scripts/seed-projects.mjs
//
// Needs VITE_SUPABASE_URL in .env and SUPABASE_SERVICE_ROLE_KEY in .env.local. The service
// role key can do anything to the database: keep it out of .env, which is committed.
// Refuses to run when the table already has projects, so it cannot overwrite the owner's edits.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { loadEnv, root, snapshotPath } from './env.mjs'

const BUCKET = 'project-images'
const { supabaseUrl, serviceRoleKey } = await loadEnv()
if (!supabaseUrl) throw new Error('VITE_SUPABASE_URL is not set (see .env).')
if (!serviceRoleKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set. Put it in .env.local, never in .env.')

const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } })

const { count, error: countError } = await supabase.from('projects').select('id', { count: 'exact', head: true })
if (countError) throw new Error(`Could not read the projects table (has the migration been run?): ${countError.message}`)
if (count > 0) throw new Error(`The projects table already has ${count} rows. Nothing was changed.`)

const rows = JSON.parse(await readFile(snapshotPath, 'utf8'))
for (const row of rows) {
  // Screenshots that ship with the site move into storage, so the owner can replace them later.
  if (row.image_url.startsWith('/shots/')) {
    const name = path.basename(row.image_url)
    const file = await readFile(path.join(root, 'public', 'shots', name))
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(name, file, { contentType: 'image/webp', cacheControl: '31536000', upsert: true })
    if (error) throw new Error(`Could not upload ${name}: ${error.message}`)
    row.image_url = supabase.storage.from(BUCKET).getPublicUrl(name).data.publicUrl
  }
}

const { error } = await supabase.from('projects').insert(rows)
if (error) throw new Error(`Could not insert the projects: ${error.message}`)
console.log(`Added ${rows.length} projects and their screenshots. Run "npm run build" to refresh the snapshot.`)
