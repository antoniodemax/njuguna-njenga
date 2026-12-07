// Project data: its shape, where it comes from, and the small rules the pages share.
// Public pages read it with plain fetch, so they never load the Supabase SDK.

export interface Project {
  id: string
  name: string
  category: string
  /** Shown beside the name. Says honestly how finished the thing is. */
  status: string
  line: string
  image: string
  live: string
  repo?: string
  /** Shown on the home page. Every project is on the "All projects" page. */
  featured: boolean
  /** Lower comes first. Set by the owner in the admin. */
  position: number
}

/** A row of the `projects` table, as the database returns it. */
export interface ProjectRow {
  id: string
  name: string
  category: string
  status: string
  line: string
  image_url: string
  live_url: string
  repo_url: string | null
  featured: boolean
  position: number
}

export const PROJECT_COLUMNS = 'id,name,category,status,line,image_url,live_url,repo_url,featured,position'

export function fromRow(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    status: row.status,
    line: row.line,
    image: row.image_url,
    live: row.live_url,
    ...(row.repo_url ? { repo: row.repo_url } : {}),
    featured: row.featured,
    position: row.position,
  }
}

/** Owner's order; ties fall back to the name so the order never shuffles between loads. */
export function sortByPosition(projects: readonly Project[]): Project[] {
  return [...projects].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))
}

/** The projects the owner switched on for the home page, in his order. */
export function featuredProjects(projects: readonly Project[]): Project[] {
  return sortByPosition(projects).filter((project) => project.featured)
}

/** Each category once, in the order it first appears, with how many projects it has. */
export function categoriesOf(projects: readonly Project[]): { name: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const project of sortByPosition(projects)) counts.set(project.category, (counts.get(project.category) ?? 0) + 1)
  return [...counts].map(([name, count]) => ({ name, count }))
}

export function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export const supabaseUrl = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '').replace(/\/$/, '')
export const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? ''
/** False until the Supabase address and key are in `.env`; the site then runs from the saved snapshot. */
export const databaseConnected = Boolean(supabaseUrl && supabaseAnonKey)

/** Reads every project straight from the database. Throws if it cannot. */
export async function fetchProjects(signal?: AbortSignal): Promise<Project[]> {
  const response = await fetch(`${supabaseUrl}/rest/v1/projects?select=${PROJECT_COLUMNS}&order=position.asc,name.asc`, {
    headers: { apikey: supabaseAnonKey },
    signal,
  })
  if (!response.ok) throw new Error(`Projects request failed with status ${response.status}`)
  const rows = (await response.json()) as ProjectRow[]
  return rows.map(fromRow)
}
