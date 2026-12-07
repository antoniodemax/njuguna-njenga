import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App.tsx'
import { snapshotProjects } from './hooks/useProjects'
import { supabaseUrl } from './lib/projects'

export { profileJsonLd, siteUrl } from './seo'
export { supabaseUrl }

/** How many projects the build knows about, for the page descriptions. */
export const projectCount = snapshotProjects.length

/** Renders one page to HTML at build time so crawlers get real content, not an empty shell. */
export function render(url: string) {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  )
}
