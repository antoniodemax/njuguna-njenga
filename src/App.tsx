import { LazyMotion } from 'motion/react'
import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AllProjects } from './pages/AllProjects'
import { Home } from './pages/Home'

// The animation engine loads separately, after the page is already readable.
const loadMotion = () => import('./motion-features').then((mod) => mod.default)

// The owner's admin, and the database library it needs, load only when someone opens /admin.
const Admin = lazy(() => import('./pages/Admin'))

/** A new page starts at its top, the way a full page load would. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

function App() {
  return (
    <LazyMotion features={loadMotion} strict>
      <ScrollToTop />
      <Routes>
        <Route path="/projects" element={<AllProjects />} />
        <Route
          path="/admin"
          element={
            <Suspense fallback={null}>
              <Admin />
            </Suspense>
          }
        />
        <Route path="*" element={<Home />} />
      </Routes>
    </LazyMotion>
  )
}

export default App
