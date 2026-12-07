import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { InstallBar } from '../components/InstallBar'
import { ProjectCard } from '../components/ProjectCard'
import { SheetHeader } from '../components/SheetHeader'
import { TitleBlock } from '../components/TitleBlock'
import { useProjects } from '../hooks/useProjects'
import { categoriesOf } from '../lib/projects'

const pill =
  'flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 font-display text-[1.0625rem] font-semibold transition-colors duration-200'

/** Every project on one page, filtered by kind. */
export function AllProjects() {
  const projects = useProjects()
  const categories = categoriesOf(projects)
  const [picked, setPicked] = useState<string | null>(null)
  // A category can disappear when the live list arrives; fall back to showing everything.
  const category = picked && categories.some((item) => item.name === picked) ? picked : null
  const shown = category ? projects.filter((project) => project.category === category) : projects

  const filters = [{ name: null as string | null, label: 'All', count: projects.length }].concat(
    categories.map((item) => ({ name: item.name, label: item.name, count: item.count })),
  )

  return (
    <>
      <SheetHeader />
      <main>
        <section aria-labelledby="all-projects-title" className="relative -mt-[4.5rem] overflow-hidden px-5 pt-[4.5rem] sm:px-8">
          {/* Ember light behind the heading, as on the home page */}
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
            <div className="glow hero-glow left-[62%] top-[-55%] h-[130%] w-[120%] -translate-x-1/2 sm:w-[90%]" />
            <div className="grain" />
            <div className="absolute inset-x-0 bottom-0 h-[55%] bg-linear-to-b from-transparent to-ground" />
          </div>

          <div className="relative mx-auto max-w-[1200px] pb-10 pt-12 sm:pt-16 md:pb-14">
            <a
              href="/#projects"
              className="inline-flex min-h-11 items-center gap-2 font-display text-lg font-semibold underline-offset-[6px] hover:underline hover:decoration-ember hover:decoration-2"
            >
              <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
              Back to home
            </a>
            <h1
              id="all-projects-title"
              className="hero-hello mt-4 max-w-[12ch] font-display text-[clamp(3rem,10vw,7rem)] font-bold leading-[0.9] tracking-[-0.01em]"
            >
              Everything I have built
            </h1>
            <p className="mt-5 max-w-[46ch] text-lg text-muted">
              {projects.length} {projects.length === 1 ? 'project' : 'projects'}, each with its live site and, where it is
              public, its code. Pick a kind to narrow the list.
            </p>

            <div role="group" aria-label="Filter projects by kind" className="mt-8 flex flex-wrap gap-2">
              {filters.map((filter) => {
                const on = filter.name === category
                return (
                  <button
                    key={filter.label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPicked(filter.name)}
                    className={`${pill} ${
                      on
                        ? 'border-ember bg-ember text-[#1a0d05]'
                        : 'border-line bg-white/5 text-fg hover:border-white/40 hover:bg-white/10'
                    }`}
                  >
                    {filter.label}
                    <span className={`text-[0.95rem] ${on ? 'text-[#1a0d05]/70' : 'text-muted'}`}>{filter.count}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        <section aria-label="Projects" className="px-5 pb-16 pt-6 sm:px-8 md:pb-24">
          <p aria-live="polite" className="sr-only">
            Showing {shown.length} of {projects.length} projects
          </p>
          {/* Keyed by the filter so the cards rise in again each time the list changes. */}
          <ul key={category ?? 'all'} className="mx-auto grid max-w-[1200px] gap-x-10 gap-y-14 md:grid-cols-2 xl:grid-cols-3 xl:gap-x-8">
            {shown.map((project, i) => (
              <li key={project.id} className="card-rise" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
                <ProjectCard project={project} heading="h2" />
              </li>
            ))}
          </ul>
        </section>
      </main>
      <TitleBlock />
      <InstallBar />
    </>
  )
}
