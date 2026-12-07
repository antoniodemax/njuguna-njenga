import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProjects } from '../hooks/useProjects'
import { featuredProjects } from '../lib/projects'
import { ProjectCard } from './ProjectCard'

/** Home page: the projects the owner chose to show here, and the way to the full list. */
export function Projects() {
  const all = useProjects()
  const featured = featuredProjects(all)
  // Wide screens: two staggered columns, with the heading at the top of the right one.
  // Phones: the same elements in one column (the column wrappers dissolve), in the owner's order.
  const columns = [0, 1].map((side) => featured.map((project, i) => ({ project, i })).filter(({ i }) => i % 2 === side))

  return (
    <section id="projects" aria-labelledby="projects-title" className="px-5 py-16 sm:px-8 md:py-24">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-14 md:grid md:grid-cols-2 md:gap-x-10 md:gap-y-0 lg:gap-x-16">
        {columns.map((column, side) => (
          <div key={side} className={`contents md:grid md:content-start md:gap-20 ${side === 1 ? 'md:pt-6' : ''}`}>
            {side === 1 && (
              <div className="order-first md:order-none">
                <h2
                  id="projects-title"
                  className="font-display text-[clamp(2.5rem,6vw,4.25rem)] font-bold leading-[0.95] tracking-[-0.01em]"
                >
                  Things I have built
                </h2>
                <p className="mt-4 max-w-[38ch] text-lg text-muted">
                  Products you can open and use right now. Each one has its live site and, where it is public, its
                  code.
                </p>
              </div>
            )}
            {column.map(({ project, i }) => (
              <div key={project.id} style={{ order: i + 1 }} className="md:order-none!">
                <ProjectCard project={project} />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="mx-auto mt-16 flex max-w-[1200px] flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line pt-8 md:mt-24">
        <p className="max-w-[40ch] text-lg text-muted">
          {all.length > featured.length
            ? `These are ${featured.length} of the ${all.length} projects I have shipped.`
            : 'Every project, on one page, with filters by kind.'}
        </p>
        <Link to="/projects" className="btn btn-primary">
          View all projects
          <span aria-hidden="true" className="rounded-full bg-[#1a0d05]/15 px-2 text-[0.95rem]">
            {all.length}
          </span>
          <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
