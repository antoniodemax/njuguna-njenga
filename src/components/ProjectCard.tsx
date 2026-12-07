import { ArrowUpRight, Code } from 'lucide-react'
import type { Project } from '../lib/projects'

interface Props {
  project: Project
  /** The card's heading level, so it fits under the page's own headings. */
  heading?: 'h2' | 'h3'
}

/** One project: screenshot, name, honest status, a line about it, and its links. */
export function ProjectCard({ project, heading: Heading = 'h3' }: Props) {
  return (
    <article>
      <a
        href={project.live}
        target="_blank"
        rel="noreferrer"
        aria-label={`Open ${project.name} live site`}
        className="group block overflow-hidden rounded-3xl border border-line bg-surface transition-transform duration-300 hover:-translate-y-1.5"
      >
        <img
          src={project.image}
          alt={`Screenshot of ${project.name}`}
          width={960}
          height={600}
          loading="lazy"
          decoding="async"
          className="aspect-[16/10] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </a>
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <Heading className="font-display text-3xl font-semibold leading-tight">{project.name}</Heading>
        <p className="flex items-center gap-2 text-[0.95rem] text-muted">
          <span aria-hidden="true" className="size-2 rounded-full bg-live" />
          {project.status}
        </p>
      </div>
      <p className="mt-2 max-w-[52ch] text-muted">{project.line}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a href={project.live} target="_blank" rel="noreferrer" className="btn btn-primary">
          Open live site<span className="sr-only">: {project.name}</span>
          <ArrowUpRight size={17} strokeWidth={2} aria-hidden="true" />
        </a>
        {project.repo && (
          <a href={project.repo} target="_blank" rel="noreferrer" className="btn btn-ghost">
            <Code size={17} strokeWidth={2} aria-hidden="true" />
            Code<span className="sr-only"> for {project.name}</span>
          </a>
        )}
        <span className="ml-1 rounded-full border border-line px-3 py-1 text-[0.9rem] text-muted">
          {project.category}
        </span>
      </div>
    </article>
  )
}
