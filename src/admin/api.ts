import { PROJECT_COLUMNS, supabaseUrl, type ProjectRow } from '../lib/projects'
import { IMAGE_BUCKET, supabase } from '../lib/supabase'
import { prepareScreenshot } from './image'

/** What the form sends: everything about a project except its id and place in the list. */
export type ProjectInput = Omit<ProjectRow, 'id' | 'position'>

function client() {
  if (!supabase) throw new Error('The database is not connected.')
  return supabase
}

/** Turns the database's refusal into a sentence the owner can act on. */
function explain(error: { message: string; code?: string }): Error {
  if (error.code === '42P01' || error.code === 'PGRST205') {
    return new Error('This table does not exist yet. Run the newest file in supabase/migrations in the Supabase SQL editor.')
  }
  if (error.code === '42501' || /row-level security/i.test(error.message)) {
    return new Error('This account is not allowed to make changes. Its user id must be in the owners table.')
  }
  return new Error(error.message)
}

export async function listProjects(): Promise<ProjectRow[]> {
  const { data, error } = await client().from('projects').select(PROJECT_COLUMNS).order('position').order('name')
  if (error) throw explain(error)
  return data as unknown as ProjectRow[]
}

export async function createProject(input: ProjectInput, position: number): Promise<void> {
  const { error } = await client().from('projects').insert({ ...input, position })
  if (error) throw explain(error)
}

export async function updateProject(id: string, changes: Partial<ProjectInput & { position: number }>): Promise<void> {
  // Ask for the row back: a write that security rules block changes nothing and reports no error.
  const { data, error } = await client().from('projects').update(changes).eq('id', id).select('id')
  if (error) throw explain(error)
  if (!data?.length) throw explain({ message: 'row-level security' })
}

export async function deleteProject(row: ProjectRow): Promise<void> {
  const { data, error } = await client().from('projects').delete().eq('id', row.id).select('id')
  if (error) throw explain(error)
  if (!data?.length) throw explain({ message: 'row-level security' })
  await removeScreenshot(row.image_url)
}

/** Saves a new order: each row's position becomes its place in `ordered`. Only changed rows are written. */
export async function saveOrder(ordered: ProjectRow[]): Promise<void> {
  const moved = ordered.map((row, i) => ({ row, position: i + 1 })).filter(({ row, position }) => row.position !== position)
  await Promise.all(moved.map(({ row, position }) => updateProject(row.id, { position })))
}

const publicPrefix = `${supabaseUrl}/storage/v1/object/public/${IMAGE_BUCKET}/`

/** Resizes and uploads a screenshot, and returns the public address to store on the project. */
export async function uploadScreenshot(file: File): Promise<string> {
  const blob = await prepareScreenshot(file)
  const extension = blob.type === 'image/webp' ? 'webp' : 'png'
  const path = `${crypto.randomUUID()}.${extension}`
  const { error } = await client()
    .storage.from(IMAGE_BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw explain(error)
  return publicPrefix + path
}

/** Deletes a screenshot that is no longer used. Images that ship with the site are left alone. */
export async function removeScreenshot(imageUrl: string): Promise<void> {
  if (!imageUrl.startsWith(publicPrefix)) return
  const { error } = await client().storage.from(IMAGE_BUCKET).remove([imageUrl.slice(publicPrefix.length)])
  // The project itself is already saved; a leftover file is not worth failing over.
  if (error) console.warn('Could not delete the old screenshot:', error.message)
}

// Skills and certifications: plain rows, with no files attached.

export type ContentTable = 'skill_groups' | 'certifications'

export async function listRows<T>(table: ContentTable, columns: string): Promise<T[]> {
  const { data, error } = await client().from(table).select(columns).order('position').order('name')
  if (error) throw explain(error)
  return data as unknown as T[]
}

export async function insertRow(table: ContentTable, values: Record<string, unknown>): Promise<void> {
  const { error } = await client().from(table).insert(values)
  if (error) throw explain(error)
}

export async function updateRow(table: ContentTable, id: string, changes: Record<string, unknown>): Promise<void> {
  // Ask for the row back: a write that security rules block changes nothing and reports no error.
  const { data, error } = await client().from(table).update(changes).eq('id', id).select('id')
  if (error) throw explain(error)
  if (!data?.length) throw explain({ message: 'row-level security' })
}

export async function deleteRow(table: ContentTable, id: string): Promise<void> {
  const { data, error } = await client().from(table).delete().eq('id', id).select('id')
  if (error) throw explain(error)
  if (!data?.length) throw explain({ message: 'row-level security' })
}

/** Swaps the places of two rows in a list. */
export async function swapPositions(table: ContentTable, a: { id: string; position: number }, b: { id: string; position: number }) {
  // Rows that were given the same position still need to end up in a different order.
  const [first, second] = a.position === b.position ? [b.position, b.position + 1] : [b.position, a.position]
  await Promise.all([updateRow(table, a.id, { position: first }), updateRow(table, b.id, { position: second })])
}
