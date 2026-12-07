// Skills and certifications: their shape, the small rules the pages share, and how they are read.
import { supabaseAnonKey, supabaseUrl } from './projects'

/** One skill area ("AI and ML") and the skills in it, as stored in `skill_groups`. */
export interface SkillGroup {
  id: string
  name: string
  items: string[]
  position: number
}

/** One certificate or award, as stored in `certifications`. */
export interface Certification {
  id: string
  /** Certificates with the same group name are shown under one heading. */
  group_name: string
  name: string
  issuer: string | null
  year: string | null
  in_progress: boolean
  position: number
}

export const SKILL_COLUMNS = 'id,name,items,position'
export const CERTIFICATION_COLUMNS = 'id,group_name,name,issuer,year,in_progress,position'

const byPosition = <T extends { position: number; name: string }>(rows: readonly T[]) =>
  [...rows].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))

export const sortSkillGroups = (rows: readonly SkillGroup[]) => byPosition(rows)

/** Certificates under their headings. A heading sits where its first certificate sits. */
export function groupCertifications(rows: readonly Certification[]): { name: string; items: Certification[] }[] {
  const groups = new Map<string, Certification[]>()
  for (const row of byPosition(rows)) groups.set(row.group_name, [...(groups.get(row.group_name) ?? []), row])
  return [...groups].map(([name, items]) => ({ name, items }))
}

/** Turns what the owner typed, one skill per line or separated by commas, into a clean list. */
export function parseSkillItems(text: string): string[] {
  const seen = new Set<string>()
  return text
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter((item) => item && !seen.has(item.toLowerCase()) && seen.add(item.toLowerCase()))
}

async function fetchRows<T>(table: string, columns: string): Promise<T[]> {
  const response = await fetch(`${supabaseUrl}/rest/v1/${table}?select=${columns}&order=position.asc,name.asc`, {
    headers: { apikey: supabaseAnonKey },
  })
  if (!response.ok) throw new Error(`${table} request failed with status ${response.status}`)
  return (await response.json()) as T[]
}

export const fetchSkillGroups = () => fetchRows<SkillGroup>('skill_groups', SKILL_COLUMNS)
export const fetchCertifications = () => fetchRows<Certification>('certifications', CERTIFICATION_COLUMNS)
