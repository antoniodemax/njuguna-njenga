import { ImageUp } from 'lucide-react'
import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { isHttpsUrl, type ProjectRow } from '../lib/projects'
import { removeScreenshot, uploadScreenshot, type ProjectInput } from './api'

interface Props {
  /** The project being edited, or null when adding a new one. */
  project: ProjectRow | null
  /** Kinds and statuses already in use, offered as suggestions so the filters stay tidy. */
  categories: string[]
  statuses: string[]
  onSave: (input: ProjectInput) => Promise<void>
  onCancel: () => void
}

const label = 'mb-1.5 block font-display text-lg font-semibold'
const hint = 'mt-1.5 text-[0.9rem] text-muted'

export function ProjectForm({ project, categories, statuses, onSave, onCancel }: Props) {
  const id = useId()
  const [name, setName] = useState(project?.name ?? '')
  const [category, setCategory] = useState(project?.category ?? '')
  const [status, setStatus] = useState(project?.status ?? 'Live demo')
  const [line, setLine] = useState(project?.line ?? '')
  const [live, setLive] = useState(project?.live_url ?? '')
  const [repo, setRepo] = useState(project?.repo_url ?? '')
  const [featured, setFeatured] = useState(project?.featured ?? true)
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Show the picked image straight away, before it is uploaded.
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => {
    if (!preview) return
    return () => URL.revokeObjectURL(preview)
  }, [preview])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const liveUrl = live.trim()
    const repoUrl = repo.trim()
    if (!isHttpsUrl(liveUrl)) return setError('The live site link must start with https://')
    if (repoUrl && !isHttpsUrl(repoUrl)) return setError('The code link must start with https://, or be left empty.')
    if (!file && !project) return setError('Choose a screenshot for the card.')

    setSaving(true)
    setError(null)
    let uploaded: string | null = null
    try {
      if (file) uploaded = await uploadScreenshot(file)
      await onSave({
        name: name.trim(),
        category: category.trim(),
        status: status.trim(),
        line: line.trim(),
        image_url: uploaded ?? project!.image_url,
        live_url: liveUrl,
        repo_url: repoUrl || null,
        featured,
      })
      // The old screenshot is replaced; remove it only once the project has been saved.
      if (uploaded && project) await removeScreenshot(project.image_url)
    } catch (cause) {
      // Do not leave a new image behind for a project that was not saved.
      if (uploaded) await removeScreenshot(uploaded)
      setError(cause instanceof Error ? cause.message : 'The project could not be saved.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} aria-labelledby={`${id}-title`} className="glass rounded-3xl p-5 sm:p-8">
      <h2 id={`${id}-title`} className="font-display text-3xl font-bold leading-tight">
        {project ? `Edit ${project.name}` : 'Add a project'}
      </h2>

      <div className="mt-6 grid gap-x-8 gap-y-5 md:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className={label}>
            Name
          </label>
          <input id={`${id}-name`} required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor={`${id}-category`} className={label}>
            Kind
          </label>
          <input
            id={`${id}-category`}
            required
            maxLength={40}
            list={`${id}-categories`}
            placeholder="AI assistant"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="field"
          />
          <datalist id={`${id}-categories`}>
            {categories.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <p className={hint}>Visitors filter the full list by this. Reuse an existing kind where one fits.</p>
        </div>
        <div className="md:col-span-2">
          <label htmlFor={`${id}-line`} className={label}>
            What it is, in a sentence or two
          </label>
          <textarea
            id={`${id}-line`}
            required
            rows={3}
            maxLength={280}
            value={line}
            onChange={(e) => setLine(e.target.value)}
            className="field resize-y"
          />
        </div>
        <div>
          <label htmlFor={`${id}-live`} className={label}>
            Live site link
          </label>
          <input
            id={`${id}-live`}
            type="url"
            required
            placeholder="https://"
            value={live}
            onChange={(e) => setLive(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor={`${id}-repo`} className={label}>
            Code link <span className="font-sans text-[0.9rem] font-normal text-muted">(optional)</span>
          </label>
          <input
            id={`${id}-repo`}
            type="url"
            placeholder="https://github.com/…"
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor={`${id}-status`} className={label}>
            Status
          </label>
          <input
            id={`${id}-status`}
            required
            maxLength={40}
            list={`${id}-statuses`}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="field"
          />
          <datalist id={`${id}-statuses`}>
            {statuses.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <p className={hint}>Say honestly how finished it is, for example “Live demo” or “Hackathon prototype”.</p>
        </div>
        <div>
          <label htmlFor={`${id}-shot`} className={label}>
            Screenshot
          </label>
          <div className="flex items-center gap-4">
            {(preview ?? project?.image_url) && (
              <img
                src={preview ?? project?.image_url}
                alt=""
                className="aspect-[16/10] w-28 shrink-0 rounded-xl border border-line object-cover object-top"
              />
            )}
            <label htmlFor={`${id}-shot`} className="btn btn-ghost cursor-pointer focus-within:outline-2 focus-within:outline-ember">
              <ImageUp size={17} strokeWidth={2} aria-hidden="true" />
              {file || project ? 'Replace image' : 'Choose image'}
              <input
                id={`${id}-shot`}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </label>
          </div>
          <p className={hint}>Any size. It is cut to 16:10 from the top and shrunk before upload.</p>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 md:col-span-2">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="size-5 accent-(--ember)"
          />
          <span>
            <span className="font-display text-lg font-semibold">Show on the home page</span>
            <span className="block text-[0.9rem] text-muted">Every project is always on the “All projects” page.</span>
          </span>
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-redline/50 bg-redline/10 px-4 py-3 text-redline">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <button type="submit" disabled={saving} className="btn btn-primary cursor-pointer disabled:cursor-wait disabled:opacity-60">
          {saving ? 'Saving…' : project ? 'Save changes' : 'Add project'}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className="btn btn-ghost cursor-pointer disabled:opacity-60">
          Cancel
        </button>
      </div>
    </form>
  )
}
