// Loads .env and .env.local for the build scripts, the way Vite does for the app.
// Values already set in the environment (for example by Vercel) win; .env.local wins over .env.
import { existsSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export async function loadEnv() {
  const fromFiles = {}
  for (const name of ['.env', '.env.local']) {
    const file = path.join(root, name)
    if (existsSync(file)) Object.assign(fromFiles, parseEnv(await readFile(file, 'utf8')))
  }
  const env = { ...fromFiles, ...process.env }
  return {
    supabaseUrl: (env.VITE_SUPABASE_URL ?? '').replace(/\/$/, ''),
    anonKey: env.VITE_SUPABASE_ANON_KEY ?? '',
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  }
}

export const snapshotPath = path.join(root, 'src', 'content', 'projects.snapshot.json')
export const COLUMNS = 'id,name,category,status,line,image_url,live_url,repo_url,featured,position'
