import { ArrowDown, ArrowUp } from 'lucide-react'

interface Props {
  /** What is being moved, for screen readers and the hover text. */
  name: string
  /** Its place in the list, counting from 1, and how long the list is. */
  place: number
  total: number
  busy: boolean
  onUp: () => void
  onDown: () => void
}

const arrow =
  'grid size-9 cursor-pointer place-items-center rounded-lg transition-colors duration-200 hover:bg-white/12 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent'

/** Says where an item sits in the list and moves it one place earlier or later. */
export function OrderButtons({ name, place, total, busy, onUp, onDown }: Props) {
  return (
    <div className="flex shrink-0 items-center gap-0.5 rounded-xl border border-line bg-white/5 py-1 pl-3 pr-1">
      <span className="mr-1.5 whitespace-nowrap text-[0.9rem] text-muted">
        Shown <span className="font-semibold text-fg tabular-nums">{place}</span> of {total}
      </span>
      <button type="button" disabled={busy || place === 1} onClick={onUp} title="Show earlier on the site" aria-label={`Move ${name} earlier`} className={arrow}>
        <ArrowUp size={18} strokeWidth={2} aria-hidden="true" />
      </button>
      <button type="button" disabled={busy || place === total} onClick={onDown} title="Show later on the site" aria-label={`Move ${name} later`} className={arrow}>
        <ArrowDown size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  )
}

/** One line above a list that explains what its order means. */
export function OrderHint({ children }: { children: string }) {
  return <p className="mt-10 text-[0.95rem] text-muted">{children}</p>
}
