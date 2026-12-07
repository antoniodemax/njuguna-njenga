// Service worker. Generated into dist/sw.js at build time: the version, the pages and the
// list of files to save are filled in by scripts/prerender.mjs.
//
// What it does:
// - Saves the pages and their files on the device at first visit, so later visits open
//   instantly and the site still opens with no connection.
// - Pages: tries the network first, so a new deployment shows up straight away. If the
//   network has not answered within two seconds, or there is no connection, it shows
//   the saved copy of that page instead and refreshes it in the background.
// - The owner's admin is never saved or served from a saved copy.
// - Fingerprinted files under /assets/: served from the saved copy (their names change
//   whenever their content does, so a saved copy is never stale).
// - Project screenshots kept in the database's storage: saved copy first, refreshed in
//   the background, so they still show offline.
// - Everything else on this site: saved copy first, refreshed in the background.
const VERSION = '__VERSION__'
const CACHE = `site-${VERSION}`
// Prerendered pages, by path: "/" and "/projects".
const PAGES = __PAGES__
const PRECACHE = __PRECACHE__
// Where uploaded screenshots are served from. Empty when no database is connected.
const IMAGE_ORIGIN = '__IMAGE_ORIGIN__'
// Match on the address alone. Fonts and scripts are requested with different headers
// than the ones they were saved with, and must still be found.
const MATCH = { ignoreSearch: true, ignoreVary: true }
// How long a page load waits for the network before showing the saved copy.
const NETWORK_WAIT_MS = 2000

// "/projects/" and "/projects" are the same page.
const pageKey = (pathname) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/')

// A response that arrived through a redirect cannot be used to answer a page load,
// so save a plain copy of it instead.
const plain = (response) =>
  response.redirected
    ? new Response(response.body, { status: response.status, statusText: response.statusText, headers: response.headers })
    : response

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.all([
          cache.addAll(PRECACHE),
          ...PAGES.map((page) =>
            fetch(page).then((response) => {
              if (!response.ok) throw new Error(`Could not save ${page}: ${response.status}`)
              return cache.put(page, plain(response))
            }),
          ),
        ]),
      )
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  if (IMAGE_ORIGIN && url.origin === IMAGE_ORIGIN) {
    // Only public screenshots; reads and writes of the data itself always go to the network.
    if (!url.pathname.startsWith('/storage/v1/object/public/')) return
    event.respondWith(
      caches.match(request.url, MATCH).then((saved) => {
        // Asked for in a way that lets the copy be read and saved at its real size.
        const fresh = fetch(request.url, { mode: 'cors', credentials: 'omit' }).then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request.url, copy))
          }
          return response
        })
        if (saved) {
          event.waitUntil(fresh.catch(() => undefined))
          return saved
        }
        // If storage refuses that kind of request, load the image the ordinary way, unsaved.
        return fresh.catch(() => fetch(request))
      }),
    )
    return
  }

  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    const key = pageKey(url.pathname)
    // The admin always comes from the network, and pages that were never prerendered are left alone.
    if (!PAGES.includes(key)) return
    // Fresh page from the network when it answers promptly; otherwise the saved copy.
    const fresh = fetch(request).then((response) => {
      if (response.ok) {
        const copy = plain(response.clone())
        caches.open(CACHE).then((cache) => cache.put(key, copy))
      }
      return response
    })
    const saved = caches.match(key, MATCH)
    const savedAfterWait = new Promise((resolve) => setTimeout(resolve, NETWORK_WAIT_MS)).then(() => saved)
    event.respondWith(
      Promise.race([fresh, savedAfterWait.then((response) => response || fresh)]).catch(() =>
        saved.then((response) => response || Response.error()),
      ),
    )
    // Keep the worker alive until the background refresh has been saved.
    event.waitUntil(fresh.catch(() => undefined))
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request, MATCH).then(
        (saved) =>
          saved ||
          fetch(request).then((response) => {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
            return response
          }),
      ),
    )
    return
  }

  event.respondWith(
    caches.match(request, MATCH).then((saved) => {
      const fresh = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => saved)
      return saved || fresh
    }),
  )
})
