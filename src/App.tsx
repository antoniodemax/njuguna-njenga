import { LazyMotion } from 'motion/react'
import { lazy, Suspense } from 'react'
import { usePath } from './lib/path'
import { AllProjects } from './pages/AllProjects'
import { Home } from './pages/Home'

// The animation engine loads separately, after the page is already readable.
const loadMotion = () => import('./motion-features').then((mod) => mod.default)

// The owner's admin, and the database library it needs, load only when someone opens /admin.
const Admin = lazy(() => import('./pages/Admin'))

function App() {
  const path = usePath()
  return (
    <LazyMotion features={loadMotion} strict>
      {path === '/projects' ? (
        <AllProjects />
      ) : path === '/admin' ? (
        <Suspense fallback={null}>
          <Admin />
        </Suspense>
      ) : (
        <Home />
      )}
    </LazyMotion>
  )
}

export default App
