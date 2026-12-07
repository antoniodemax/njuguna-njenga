import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { refreshCertifications } from '../hooks/useSkills'
import { CERTIFICATION_COLUMNS, groupCertifications, type Certification } from '../lib/skills'
import { deleteRow, insertRow, swapPositions, updateRow } from './api'
import { alertBox, dangerButton, dangerIconButton, fieldHint, fieldLabel, iconButton, pageTitle } from './ui'
import { useRows } from './useRows'

type CertificationInput = Omit<Certification, 'id' | 'position'>

function CertificationForm({
  cert,
  groups,
  busy,
  onSave,
  onCancel,
}: {
  cert: Certification | null
  groups: string[]
  busy: boolean
  onSave: (input: CertificationInput) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(cert?.name ?? '')
  const [group, setGroup] = useState(cert?.group_name ?? groups[0] ?? '')
  const [issuer, setIssuer] = useState(cert?.issuer ?? '')
  const [year, setYear] = useState(cert?.year ?? '')
  const [inProgress, setInProgress] = useState(cert?.in_progress ?? false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSave({
      name: name.trim(),
      group_name: group.trim(),
      issuer: issuer.trim() || null,
      year: year.trim() || null,
      in_progress: inProgress,
    })
  }

  return (
    <form onSubmit={submit} className="glass rounded-3xl p-5 sm:p-8">
      <h2 className="font-display text-3xl font-bold leading-tight">
        {cert ? 'Edit certification' : 'Add a certification or award'}
      </h2>
      <div className="mt-6 grid gap-x-8 gap-y-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="cert-name" className={fieldLabel}>
            Name
          </label>
          <input id="cert-name" required maxLength={160} value={name} onChange={(e) => setName(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="cert-group" className={fieldLabel}>
            Heading it goes under
          </label>
          <input
            id="cert-group"
            required
            maxLength={60}
            list="cert-groups"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="field"
          />
          <datalist id="cert-groups">
            {groups.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <p className={fieldHint}>Pick an existing heading, or type a new one to start a new group.</p>
        </div>
        <div>
          <label htmlFor="cert-issuer" className={fieldLabel}>
            Issued by <span className="font-sans text-[0.9rem] font-normal text-muted">(optional)</span>
          </label>
          <input id="cert-issuer" maxLength={80} placeholder="AWS" value={issuer} onChange={(e) => setIssuer(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="cert-year" className={fieldLabel}>
            When <span className="font-sans text-[0.9rem] font-normal text-muted">(optional)</span>
          </label>
          <input id="cert-year" maxLength={20} placeholder="2026" value={year} onChange={(e) => setYear(e.target.value)} className="field" />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 self-end">
          <input type="checkbox" checked={inProgress} onChange={(e) => setInProgress(e.target.checked)} className="size-5 accent-(--ember)" />
          <span>
            <span className="font-display text-lg font-semibold">Still in progress</span>
            <span className="block text-[0.9rem] text-muted">Shown with an “In progress” label until you untick this.</span>
          </span>
        </label>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="btn btn-primary cursor-pointer disabled:cursor-wait disabled:opacity-60">
          {busy ? 'Saving…' : cert ? 'Save changes' : 'Add'}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className="btn btn-ghost cursor-pointer">
          Cancel
        </button>
      </div>
    </form>
  )
}

/** The owner's certifications and awards, under their headings: add, edit, reorder and remove. */
export function CertificationsAdmin() {
  const { rows, busy, error, change } = useRows<Certification>('certifications', CERTIFICATION_COLUMNS, refreshCertifications)
  // 'new' while adding, a certification's id while editing it, null when the form is closed.
  const [editing, setEditing] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)

  if (!rows) return error ? <p role="alert" className={alertBox}>{error}</p> : <p className="text-muted">Loading certifications…</p>

  const groups = groupCertifications(rows)

  const save = async (input: CertificationInput) => {
    const saved = await change(() =>
      editing === 'new'
        ? insertRow('certifications', { ...input, position: Math.max(0, ...rows.map((row) => row.position)) + 1 })
        : updateRow('certifications', editing!, input),
    )
    if (saved) setEditing(null)
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Your certifications</h1>
          <p className="mt-3 text-lg text-muted">
            {rows.length} in total, {rows.filter((row) => row.in_progress).length} in progress. Changes show on the site
            straight away.
          </p>
        </div>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className="btn btn-primary cursor-pointer">
            <Plus size={18} strokeWidth={2.25} aria-hidden="true" />
            Add certification
          </button>
        )}
      </div>

      {error && <p role="alert" className={`${alertBox} mt-6`}>{error}</p>}

      {editing !== null && (
        <div className="mt-8">
          <CertificationForm
            key={editing}
            cert={rows.find((row) => row.id === editing) ?? null}
            groups={groups.map((group) => group.name)}
            busy={busy}
            onSave={(input) => void save(input)}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {rows.length === 0 && <p className="mt-10 border-t border-line pt-8 text-muted">Nothing here yet. Add the first one.</p>}

      {groups.map((group) => (
        <section key={group.name} aria-label={group.name} className="mt-10">
          <h2 className="font-display text-2xl font-semibold">
            {group.name} <span className="font-sans text-[0.95rem] font-normal text-muted">({group.items.length})</span>
          </h2>
          <ol className="glass mt-3 rounded-3xl px-5">
            {group.items.map((row, index) => (
              <li key={row.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-3 last:border-b-0 md:flex-nowrap">
                <div className="min-w-0 flex-1 basis-[16rem]">
                  <p className="font-semibold leading-snug">
                    {row.name}
                    {row.in_progress && <span className="text-ember"> · In progress</span>}
                  </p>
                  {(row.issuer || row.year) && (
                    <p className="text-[0.95rem] text-muted">{[row.issuer, row.year].filter(Boolean).join(', ')}</p>
                  )}
                </div>
                {confirming === row.id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[0.95rem]">Delete this one?</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setConfirming(null)
                        if (editing === row.id) setEditing(null)
                        void change(() => deleteRow('certifications', row.id))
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
                      onClick={() => void change(() => swapPositions('certifications', row, group.items[index - 1]))}
                      aria-label={`Move ${row.name} up`}
                      className={iconButton}
                    >
                      <ArrowUp size={19} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={busy || index === group.items.length - 1}
                      onClick={() => void change(() => swapPositions('certifications', group.items[index + 1], row))}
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
        </section>
      ))}
    </>
  )
}
