import type { Session } from '@supabase/supabase-js'
import { ArrowDown, ArrowUp, ExternalLink, LogOut, Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { createProject, deleteProject, listProjects, saveOrder, updateProject, type ProjectInput } from '../admin/api'
import { CertificationsAdmin } from '../admin/CertificationsAdmin'
import { ProjectForm } from '../admin/ProjectForm'
import { SkillsAdmin } from '../admin/SkillsAdmin'
import { iconButton } from '../admin/ui'
import { Logo } from '../components/Logo'
import { refreshProjects } from '../hooks/useProjects'
import type { ProjectRow } from '../lib/projects'
import { supabase } from '../lib/supabase'

function Shell({ children, onSignOut }: { children: ReactNode; onSignOut?: () => void }) {
  return (
    <>
      <header className="glass sticky top-0 z-30 h-[4.5rem] border-x-0! border-t-0! px-5 sm:px-8">
        <div className="mx-auto flex h-full max-w-[1000px] items-center justify-between gap-4">
          <p className="flex items-center gap-3 font-display text-2xl font-bold">
            <Logo size={34} />
            Site admin
          </p>
          <div className="flex items-center gap-2">
            <a href="/" className="btn btn-ghost">
              <ExternalLink size={17} strokeWidth={2} aria-hidden="true" />
              <span className="max-sm:sr-only">View site</span>
            </a>
            {onSignOut && (
              <button type="button" onClick={onSignOut} className="btn btn-ghost cursor-pointer">
                <LogOut size={17} strokeWidth={2} aria-hidden="true" />
                <span className="max-sm:sr-only">Sign out</span>
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="relative overflow-hidden px-5 py-10 sm:px-8 md:py-14">
        <div aria-hidden="true" className="glow left-1/2 top-[-18rem] h-[30rem] w-[80%] -translate-x-1/2 opacity-60" />
        <div className="relative mx-auto max-w-[1000px]">{children}</div>
      </main>
    </>
  )
}

function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const { error: failure } = await supabase!.auth.signInWithPassword({ email: email.trim(), password })
    // On success the page swaps to the project list by itself.
    if (failure) {
      setError(failure.message)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="glass mx-auto max-w-[26rem] rounded-3xl p-6 sm:p-8">
      <h1 className="font-display text-4xl font-bold leading-none">Sign in</h1>
      <p className="mt-3 text-muted">Only the owner of this site can change what is on it.</p>
      <label htmlFor="admin-email" className="mb-1.5 mt-6 block font-display text-lg font-semibold">
        Email
      </label>
      <input
        id="admin-email"
        type="email"
        required
        autoComplete="username"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="field"
      />
      <label htmlFor="admin-password" className="mb-1.5 mt-4 block font-display text-lg font-semibold">
        Password
      </label>
      <input
        id="admin-password"
        type="password"
        required
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="field"
      />
      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-redline/50 bg-redline/10 px-4 py-3 text-redline">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="btn btn-primary mt-6 w-full cursor-pointer justify-center disabled:cursor-wait disabled:opacity-60">
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}

function ProjectsAdmin() {
  const [rows, setRows] = useState<ProjectRow[] | null>(null)
  // 'new' while adding, a project's id while editing it, null when the form is closed.
  const [editing, setEditing] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setRows(await listProjects())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The projects could not be loaded.')
    }
  }, [])

  useEffect(() => {
    // Loading is the effect: this fetches from the database once the owner is signed in.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  /** Runs one change, then reloads the list here and for the public pages. */
  const change = async (work: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await work()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That change could not be saved.')
    }
    await load()
    void refreshProjects()
    setBusy(false)
  }

  const save = async (input: ProjectInput) => {
    // Let a failure reach the form, which shows it next to the fields.
    if (editing === 'new') await createProject(input, Math.max(0, ...(rows ?? []).map((row) => row.position)) + 1)
    else if (editing) await updateProject(editing, input)
    setEditing(null)
    await load()
    void refreshProjects()
  }

  const move = (index: number, by: -1 | 1) => {
    if (!rows) return
    const ordered = [...rows]
    const [row] = ordered.splice(index, 1)
    ordered.splice(index + by, 0, row)
    return change(() => saveOrder(ordered))
  }

  if (!rows) {
    return error ? (
      <p role="alert" className="text-redline">
        {error}
      </p>
    ) : (
      <p className="text-muted">Loading projects…</p>
    )
  }

  const onHome = rows.filter((row) => row.featured).length
  const unique = (values: string[]) => [...new Set(values)]

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(2.5rem,6vw,4.25rem)] font-bold leading-[0.95]">Your projects</h1>
          <p className="mt-3 text-lg text-muted">
            {rows.length} in total, {onHome} on the home page. Changes show on the site straight away.
          </p>
        </div>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className="btn btn-primary cursor-pointer">
            <Plus size={18} strokeWidth={2.25} aria-hidden="true" />
            Add project
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-xl border border-redline/50 bg-redline/10 px-4 py-3 text-redline">
          {error}
        </p>
      )}

      {editing !== null && (
        <div className="mt-8">
          <ProjectForm
            key={editing}
            project={rows.find((row) => row.id === editing) ?? null}
            categories={unique(rows.map((row) => row.category))}
            statuses={unique(rows.map((row) => row.status))}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {rows.length === 0 ? (
        <p className="mt-10 border-t border-line pt-8 text-muted">No projects yet. Add the first one.</p>
      ) : (
        <ol className="mt-10 grid gap-3">
          {rows.map((row, index) => (
            <li key={row.id} className="glass flex flex-wrap items-center gap-x-5 gap-y-4 rounded-3xl p-4 sm:flex-nowrap">
              <img
                src={row.image_url}
                alt=""
                width={144}
                height={90}
                loading="lazy"
                className="aspect-[16/10] w-28 shrink-0 rounded-xl border border-line object-cover object-top sm:w-36"
              />
              <div className="min-w-0 flex-1 basis-[12rem]">
                <h2 className="font-display text-2xl font-semibold leading-tight [overflow-wrap:anywhere]">{row.name}</h2>
                <p className="text-[0.95rem] text-muted">
                  {row.category} · {row.status}
                </p>
              </div>

              {confirming === row.id ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[0.95rem]">Delete {row.name} for good?</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setConfirming(null)
                      if (editing === row.id) setEditing(null)
                      void change(() => deleteProject(row))
                    }}
                    className="btn cursor-pointer border border-redline bg-redline/15 text-redline hover:bg-redline/25"
                  >
                    Delete
                  </button>
                  <button type="button" onClick={() => setConfirming(null)} className="btn btn-ghost cursor-pointer">
                    Keep
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={row.featured}
                    disabled={busy}
                    onClick={() => void change(() => updateProject(row.id, { featured: !row.featured }))}
                    className="group flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full pr-2 text-[0.95rem] disabled:cursor-wait"
                  >
                    <span className="relative h-6 w-11 shrink-0 rounded-full border border-line bg-white/10 transition-colors duration-200 group-aria-checked:border-ember group-aria-checked:bg-ember">
                      <span className="absolute left-0.5 top-1/2 size-[1.125rem] -translate-y-1/2 rounded-full bg-fg transition-transform duration-200 group-aria-checked:translate-x-5 group-aria-checked:bg-[#1a0d05]" />
                    </span>
                    Home page
                  </button>
                  <button
                    type="button"
                    disabled={busy || index === 0}
                    onClick={() => void move(index, -1)}
                    aria-label={`Move ${row.name} up`}
                    className={iconButton}
                  >
                    <ArrowUp size={19} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={busy || index === rows.length - 1}
                    onClick={() => void move(index, 1)}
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
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirming(row.id)}
                    aria-label={`Delete ${row.name}`}
                    className={`${iconButton} hover:border-redline! hover:text-redline`}
                  >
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

const tabs = [
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'certifications', label: 'Certifications' },
] as const

/** The owner's page for adding, editing, ordering and removing projects, skills and certifications. */
export default function Admin() {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('projects')
  // undefined while the saved sign-in is being checked.
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    document.title = 'Site admin'
    if (!supabase) return
    // Fires once with the saved sign-in, then again on every sign-in and sign-out.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) {
    return (
      <Shell>
        <div className="glass mx-auto max-w-[34rem] rounded-3xl p-6 sm:p-8">
          <h1 className="font-display text-4xl font-bold leading-none">Database not connected</h1>
          <p className="mt-4 text-muted">
            The site is showing the content saved with it. To edit it here, add <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to the site’s environment and deploy again. The steps are in{' '}
            <code>docs/database.md</code>.
          </p>
        </div>
      </Shell>
    )
  }

  if (session === undefined) return <Shell>{null}</Shell>

  return session ? (
    <Shell onSignOut={() => void supabase!.auth.signOut()}>
      <nav aria-label="What to edit" className="mb-10 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => setTab(item.id)}
            className={`flex min-h-11 cursor-pointer items-center rounded-full border px-5 font-display text-[1.0625rem] font-semibold transition-colors duration-200 ${
              tab === item.id
                ? 'border-ember bg-ember text-[#1a0d05]'
                : 'border-line bg-white/5 hover:border-white/40 hover:bg-white/10'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
      {tab === 'projects' && <ProjectsAdmin />}
      {tab === 'skills' && <SkillsAdmin />}
      {tab === 'certifications' && <CertificationsAdmin />}
    </Shell>
  ) : (
    <Shell>
      <SignIn />
    </Shell>
  )
}
