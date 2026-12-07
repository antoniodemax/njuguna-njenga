import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { refreshSkills } from '../hooks/useSkills'
import { parseSkillItems, SKILL_COLUMNS, type SkillGroup } from '../lib/skills'
import { deleteRow, insertRow, swapPositions, updateRow } from './api'
import { alertBox, dangerButton, dangerIconButton, fieldHint, fieldLabel, iconButton, pageTitle } from './ui'
import { useRows } from './useRows'

function SkillForm({
  group,
  busy,
  onSave,
  onCancel,
}: {
  group: SkillGroup | null
  busy: boolean
  onSave: (name: string, items: string[]) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(group?.name ?? '')
  const [text, setText] = useState(group?.items.join('\n') ?? '')
  const items = parseSkillItems(text)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSave(name.trim(), items)
  }

  return (
    <form onSubmit={submit} className="glass rounded-3xl p-5 sm:p-8">
      <h2 className="font-display text-3xl font-bold leading-tight">{group ? `Edit ${group.name}` : 'Add a skill area'}</h2>
      <label htmlFor="skill-area" className={`${fieldLabel} mt-6`}>
        Area
      </label>
      <input
        id="skill-area"
        required
        maxLength={60}
        placeholder="Cloud and DevOps"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="field"
      />
      <label htmlFor="skill-items" className={`${fieldLabel} mt-5`}>
        Skills in this area
      </label>
      <textarea
        id="skill-items"
        required
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="field resize-y"
      />
      <p className={fieldHint}>
        One per line, in the order they should appear. {items.length} {items.length === 1 ? 'skill' : 'skills'} so far.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="submit" disabled={busy || items.length === 0} className="btn btn-primary cursor-pointer disabled:cursor-default disabled:opacity-60">
          {busy ? 'Saving…' : group ? 'Save changes' : 'Add area'}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className="btn btn-ghost cursor-pointer">
          Cancel
        </button>
      </div>
    </form>
  )
}

/** The owner's list of skill areas: add, edit, reorder and remove. */
export function SkillsAdmin() {
  const { rows, busy, error, change } = useRows<SkillGroup>('skill_groups', SKILL_COLUMNS, refreshSkills)
  // 'new' while adding, an area's id while editing it, null when the form is closed.
  const [editing, setEditing] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)

  if (!rows) return error ? <p role="alert" className={alertBox}>{error}</p> : <p className="text-muted">Loading skills…</p>

  const save = async (name: string, items: string[]) => {
    const saved = await change(() =>
      editing === 'new'
        ? insertRow('skill_groups', { name, items, position: Math.max(0, ...rows.map((row) => row.position)) + 1 })
        : updateRow('skill_groups', editing!, { name, items }),
    )
    if (saved) setEditing(null)
  }

  const total = rows.reduce((sum, row) => sum + row.items.length, 0)

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Your skills</h1>
          <p className="mt-3 text-lg text-muted">
            {total} skills in {rows.length} {rows.length === 1 ? 'area' : 'areas'}. Changes show on the site straight away.
          </p>
        </div>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className="btn btn-primary cursor-pointer">
            <Plus size={18} strokeWidth={2.25} aria-hidden="true" />
            Add skill area
          </button>
        )}
      </div>

      {error && <p role="alert" className={`${alertBox} mt-6`}>{error}</p>}

      {editing !== null && (
        <div className="mt-8">
          <SkillForm
            key={editing}
            group={rows.find((row) => row.id === editing) ?? null}
            busy={busy}
            onSave={(name, items) => void save(name, items)}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {rows.length === 0 ? (
        <p className="mt-10 border-t border-line pt-8 text-muted">No skills yet. Add the first area.</p>
      ) : (
        <ol className="mt-10 grid gap-3">
          {rows.map((row, index) => (
            <li key={row.id} className="glass flex flex-wrap items-center gap-x-5 gap-y-4 rounded-3xl p-5 md:flex-nowrap">
              <div className="min-w-0 flex-1 basis-[16rem]">
                <h2 className="font-display text-2xl font-semibold leading-tight">
                  {row.name} <span className="font-sans text-[0.95rem] font-normal text-muted">({row.items.length})</span>
                </h2>
                <p className="mt-1 text-[0.95rem] text-muted">{row.items.join(', ')}</p>
              </div>
              {confirming === row.id ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[0.95rem]">Delete {row.name} and its skills?</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setConfirming(null)
                      if (editing === row.id) setEditing(null)
                      void change(() => deleteRow('skill_groups', row.id))
                    }}
                    className={dangerButton}
                  >
                    Delete
                  </button>
                  <button type="button" onClick={() => setConfirming(null)} className="btn btn-ghost cursor-pointer">
                    Keep
                  </button>
                </div>
              ) : (
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={busy || index === 0}
                    onClick={() => void change(() => swapPositions('skill_groups', row, rows[index - 1]))}
                    aria-label={`Move ${row.name} up`}
                    className={iconButton}
                  >
                    <ArrowUp size={19} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={busy || index === rows.length - 1}
                    onClick={() => void change(() => swapPositions('skill_groups', rows[index + 1], row))}
                    aria-label={`Move ${row.name} down`}
                    className={iconButton}
                  >
                    <ArrowDown size={19} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setEditing(row.id)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    aria-label={`Edit ${row.name}`}
                    className={iconButton}
                  >
                    <Pencil size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button type="button" disabled={busy} onClick={() => setConfirming(row.id)} aria-label={`Delete ${row.name}`} className={dangerIconButton}>
                    <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </>
  )
}
