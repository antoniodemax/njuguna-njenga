// Runs after the client and server builds. Writes the rendered pages, structured
// data, robots.txt, sitemap.xml and the service worker into dist/.
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const ssrDir = path.join(root, 'dist-ssr')

const { render, profileJsonLd, siteUrl, supabaseUrl, projectCount } = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href)

if (!siteUrl) throw new Error('VITE_SITE_URL is not set (see .env); canonical URL, sitemap and share image need it.')

const htmlPath = path.join(dist, 'index.html')
let html = await readFile(htmlPath, 'utf8')

const marker = '<div id="root"></div>'
if (!html.includes(marker)) throw new Error('Could not find the root element in dist/index.html')

// Inline the stylesheet: it is small, and this saves a round trip before first paint.
const cssLink = html.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/)
if (!cssLink) throw new Error('Could not find the stylesheet link in dist/index.html')
const css = await readFile(path.join(dist, cssLink[1]), 'utf8')
html = html.replace(cssLink[0], () => `<style>${css}</style>`)

// Preload the three fonts used above the fold so the headline does not reflow when they arrive.
const assets = await readdir(path.join(dist, 'assets'))
const preloads = ['barlow-condensed-latin-700-normal', 'barlow-condensed-latin-600-normal', 'barlow-latin-400-normal']
  .map((name) => assets.find((file) => file.startsWith(name) && file.endsWith('.woff2')))
  .filter(Boolean)
  .map((file) => `<link rel="preload" href="/assets/${file}" as="font" type="font/woff2" crossorigin />`)
// Screenshots and the live lists come from the database's address: open that connection early.
if (supabaseUrl) preloads.unshift(`<link rel="preconnect" href="${new URL(supabaseUrl).origin}" crossorigin />`)
html = html.replace('<title>', `${preloads.join('\n    ')}\n    <title>`)

// "<" is escaped so nothing in the data can close the script tag early.
const jsonLd = JSON.stringify(profileJsonLd()).replace(/</g, '\\u003c')
html = html.replace('</head>', `  <script type="application/ld+json">${jsonLd}</script>\n  </head>`)

// Everything above is shared. From here each page gets its own content and head.
const template = html

/** Swaps one tag in the head, and fails loudly if index.html no longer has it. */
function swap(page, pattern, replacement) {
  if (!pattern.test(page)) throw new Error(`Could not find ${pattern} in dist/index.html`)
  return page.replace(pattern, () => replacement)
}

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Gives a page other than the home page its own title, description and address. */
function withHead(page, { route, title, description }) {
  const t = escapeHtml(title)
  const d = escapeHtml(description)
  page = swap(page, /<title>[^<]*<\/title>/, `<title>${t}</title>`)
  page = swap(page, /<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${d}" />`)
  page = swap(page, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${siteUrl}${route}" />`)
  page = swap(page, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${siteUrl}${route}" />`)
  page = swap(page, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${t}" />`)
  page = swap(page, /<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${t}" />`)
  return page
}

const rendered = (route) => template.replace(marker, () => `<div id="root">${render(route)}</div>`)

const home = rendered('/')
await writeFile(htmlPath, home)

const allProjects = withHead(
  // Structured data describes the person, so it belongs to the home page only.
  rendered('/projects').replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/, ''),
  {
    route: '/projects',
    title: 'Projects | Njuguna Njenga',
    description: `All ${projectCount} projects built by Njuguna Njenga, senior AI engineer and technical architect in Nairobi, each with its live site and code.`,
  },
)
await mkdir(path.join(dist, 'projects'), { recursive: true })
await writeFile(path.join(dist, 'projects', 'index.html'), allProjects)

// The owner's admin is not prerendered: it gets the empty shell, hidden from search engines.
let admin = withHead(template.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/, ''), {
  route: '/admin',
  title: 'Site admin',
  description: 'Sign-in for the owner of this site.',
})
admin = swap(admin, /<meta name="robots" content="[^"]*" \/>/, '<meta name="robots" content="noindex, nofollow" />')
// Its own manifest, so the owner can install the admin as an app that opens straight to it.
admin = swap(admin, /<link rel="manifest" href="[^"]*" \/>/, '<link rel="manifest" href="/admin.webmanifest" />')
admin = swap(
  admin,
  /<meta name="apple-mobile-web-app-title" content="[^"]*" \/>/,
  '<meta name="apple-mobile-web-app-title" content="Site admin" />',
)
await mkdir(path.join(dist, 'admin'), { recursive: true })
await writeFile(path.join(dist, 'admin', 'index.html'), admin)

await writeFile(
  path.join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
)

const today = new Date().toISOString().slice(0, 10)
await writeFile(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${today}</lastmod>
  </url>
  <url>
    <loc>${siteUrl}/projects</loc>
    <lastmod>${today}</lastmod>
  </url>
</urlset>
`,
)

// Service worker: save the pages and everything they need on the device.
// Font files for scripts the site never uses and the unused stylesheet are left out.
const publicFiles = (await readdir(dist)).filter((file) => /\.(png|svg|pdf|webmanifest)$/.test(file) && !file.startsWith('screenshot-') && file !== 'og.png' && file !== 'admin.webmanifest')
const assetFiles = (await readdir(path.join(dist, 'assets'))).filter((file) => !file.endsWith('.css') && !file.endsWith('.woff'))
// Screenshots that ship with the site (public/shots/). Uploaded ones are saved as they are viewed.
const shots = [...new Set((home + allProjects).match(/\/shots\/[\w.-]+/g) ?? [])]
const pages = ['/', '/projects']
const precache = [...publicFiles.map((file) => `/${file}`), ...shots, ...assetFiles.map((file) => `/assets/${file}`)]
const version = createHash('sha256').update(home).update(allProjects).update(precache.join()).digest('hex').slice(0, 12)
const swTemplate = await readFile(path.join(root, 'scripts', 'sw-template.js'), 'utf8')
for (const token of ["'__VERSION__'", '__PRECACHE__', '__PAGES__', "'__IMAGE_ORIGIN__'"]) {
  if (swTemplate.split(token).length !== 2) throw new Error(`sw-template.js must contain ${token} exactly once`)
}
const sw = swTemplate
  .replace("'__VERSION__'", JSON.stringify(version))
  .replace('__PRECACHE__', JSON.stringify(precache, null, 2))
  .replace('__PAGES__', JSON.stringify(pages))
  .replace("'__IMAGE_ORIGIN__'", JSON.stringify(supabaseUrl ? new URL(supabaseUrl).origin : ''))
// A service worker with a syntax error fails silently in the browser, so check it here.
new Function(sw)
await writeFile(path.join(dist, 'sw.js'), sw)

await rm(ssrDir, { recursive: true, force: true })
console.log(
  `Prerendered ${siteUrl}/ (${(home.length / 1024).toFixed(1)} kB) and /projects (${(allProjects.length / 1024).toFixed(1)} kB), wrote the admin shell, robots.txt, sitemap.xml and sw.js (${pages.length + precache.length} files saved for offline use)`,
)
