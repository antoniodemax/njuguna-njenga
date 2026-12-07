import { useCallback, useEffect, useState } from 'react'
import { listRows, type ContentTable } from './api'

/**
 * The rows of one table for an admin screen, plus `change`, which runs one edit,
 * reloads the list here and tells the public pages to reload theirs.
 */
export function useRows<T>(table: ContentTable, columns: string, refreshSite: () => Promise<void>) {
  const [rows, setRows] = useState<T[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setRows(await listRows<T>(table, columns))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The list could not be loaded.')
    }
  }, [table, columns])

  useEffect(() => {
    // Loading is the effect: this fetches from the database once the owner is signed in.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  /** Returns true when the change was saved. */
  const change = async (work: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    let saved = true
    try {
      await work()
    } catch (cause) {
      saved = false
      setError(cause instanceof Error ? cause.message : 'That change could not be saved.')
    }
    await load()
    void refreshSite()
    setBusy(false)
    return saved
  }

  return { rows, busy, error, change }
}
