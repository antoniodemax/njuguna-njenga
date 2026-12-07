import { createClient } from '@supabase/supabase-js'
import { databaseConnected, supabaseAnonKey, supabaseUrl } from './projects'

// Only the owner's admin imports this file, so visitors never download the library.
// Null until the Supabase address and key are set in `.env`.
export const supabase = databaseConnected ? createClient(supabaseUrl, supabaseAnonKey) : null

/** Storage bucket that holds the project screenshots. */
export const IMAGE_BUCKET = 'project-images'
