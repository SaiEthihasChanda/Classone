/**
 * Post-build step: writes dist/sitemap.xml and dist/robots.txt.
 *
 * The app is a client-rendered SPA, so crawlers have no <a href> trail to the
 * product / category / news pages until JS runs. The sitemap is what actually
 * gets those URLs indexed, so it is built from two sources:
 *
 *   • the static route table below (mirrors src/router.js), and
 *   • the live catalog in Firestore, read through the public REST API — the
 *     same public read the browser does (see firestore.rules), so no service
 *     account or secret is needed in CI.
 *
 * If Firestore is unreachable the build still succeeds: the static routes are
 * written and the dynamic ones are skipped with a warning, because a slightly
 * stale sitemap is a much smaller problem than a failed deploy.
 *
 * The canonical host comes from SITE_URL so a preview channel or a domain
 * change never needs a code edit:  SITE_URL=https://example.com npm run build
 */
import { writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT       = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DIST       = resolve(ROOT, 'dist')
const SITE_URL   = (process.env.SITE_URL || 'https://classonesystems.in').replace(/\/$/, '')
const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'classone-systems'
const FS_BASE    = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`

// Public routes only. /admin/**, /login and /enquiry are deliberately absent —
// they are also disallowed in robots.txt and carry <meta name="robots"
// content="noindex"> at runtime (see src/lib/seo.js).
const STATIC_ROUTES = [
  ['/',                            '1.0', 'weekly'],
  ['/about',                       '0.8', 'monthly'],
  ['/product',                     '0.9', 'weekly'],
  ['/software',                    '0.8', 'monthly'],
  ['/myos',                        '0.7', 'monthly'],
  ['/resources',                   '0.7', 'monthly'],
  ['/batteries',                   '0.7', 'monthly'],
  ['/contact',                     '0.8', 'monthly'],
  ['/news',                        '0.7', 'weekly'],
  ['/event',                       '0.6', 'monthly'],
  // Application detail pages
  ['/spectroelectrochemistry',     '0.7', 'monthly'],
  ['/educational-kit',             '0.7', 'monthly'],
  ['/corrosion-package',           '0.7', 'monthly'],
  // Software detail pages
  ['/ps-trace',                    '0.7', 'monthly'],
  ['/multitrace-2',                '0.7', 'monthly'],
  ['/pstouch-2',                   '0.7', 'monthly'],
  ['/pstrace-xpress-2',            '0.7', 'monthly'],
]

/** POST a structured query to the Firestore REST API. */
async function runQuery(structuredQuery) {
  const res = await fetch(`${FS_BASE}:runQuery`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ structuredQuery }),
    signal:  AbortSignal.timeout(30_000),
  })
  if (!res.ok) throw new Error(`Firestore ${res.status} ${res.statusText}`)
  return (await res.json()).filter(row => row.document)
}

// Staff park not-yet-launched products under catalog/unpublished/. The public
// catalogue filters that group out (src/pages/ProductsPage.jsx), so the sitemap
// must too — otherwise a product parked there gets handed straight to Google.
const UNPUBLISHED_GROUP = '/documents/catalog/unpublished/'

/** Collection-group slugs, skipping soft-deleted and unpublished docs. */
async function slugsFromGroup(collectionId) {
  const rows = await runQuery({
    from:   [{ collectionId, allDescendants: true }],
    select: { fields: [{ fieldPath: 'slug' }, { fieldPath: 'deleted' }] },
  })
  return rows
    .filter(r => r.document.fields?.deleted?.booleanValue !== true)
    .filter(r => !r.document.name.includes(UNPUBLISHED_GROUP))
    .map(r => r.document.fields?.slug?.stringValue)
    .filter(Boolean)
}

/** Top-level collection slugs (news posts), skipping soft-deleted docs. */
async function slugsFromCollection(collectionId) {
  const rows = await runQuery({
    from:   [{ collectionId }],
    select: { fields: [{ fieldPath: 'slug' }, { fieldPath: 'deleted' }] },
  })
  return rows
    .filter(r => r.document.fields?.deleted?.booleanValue !== true)
    .map(r => r.document.fields?.slug?.stringValue)
    .filter(Boolean)
}

async function dynamicRoutes() {
  const [products, categories, news] = await Promise.all([
    slugsFromGroup('products'),
    slugsFromGroup('categories'),
    slugsFromCollection('newsposts'),
  ])
  return [
    ...categories.map(s => [`/${s}`,         '0.8', 'weekly']),
    ...products.map(s   => [`/product/${s}`, '0.7', 'weekly']),
    ...news.map(s       => [`/news/${s}`,    '0.6', 'monthly']),
  ]
}

// Some catalog slugs contain spaces and brackets, which are not legal in a
// <loc>. encodeURI percent-encodes those while leaving the "/" separators
// alone; the XML entities are escaped afterwards.
const locUrl = (base, path) => encodeURI(base + path)
  .replace(/&/g, '&amp;')
  .replace(/'/g, '&apos;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')

async function main() {
  let routes = [...STATIC_ROUTES]

  try {
    const dynamic = await dynamicRoutes()
    routes = routes.concat(dynamic)
    console.log(`sitemap: ${dynamic.length} dynamic routes from Firestore`)
  } catch (err) {
    console.warn(`sitemap: could not read Firestore (${err.message}) — writing static routes only`)
  }

  // De-duplicate: an admin-created category slug can collide with a static one.
  const seen = new Set()
  routes = routes.filter(([path]) => !seen.has(path) && seen.add(path))

  const lastmod = new Date().toISOString().slice(0, 10)
  const urls = routes.map(([path, priority, changefreq]) => `  <url>
    <loc>${locUrl(SITE_URL, path)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`).join('\n')

  writeFileSync(resolve(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`)

  writeFileSync(resolve(DIST, 'robots.txt'),
    `# Class One Systems
User-agent: *
Allow: /

# Admin console and the sign-in page — never index.
Disallow: /admin
Disallow: /admin/
Disallow: /login
Disallow: /enquiry

Sitemap: ${SITE_URL}/sitemap.xml
`)

  console.log(`sitemap: wrote ${routes.length} URLs for ${SITE_URL}`)
}

main().catch(err => { console.error('sitemap generation failed:', err); process.exit(1) })
