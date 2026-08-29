/**
 * Per-route document head management.
 *
 * The site is client-rendered, so <title>, the meta description, the canonical
 * URL and the Open Graph / Twitter card have to be rewritten on every route
 * change — otherwise every page shares the one set baked into index.html and
 * every link shared on WhatsApp / LinkedIn previews as the homepage.
 *
 * Google renders JS before indexing, so tags applied here are picked up. Link
 * unfurlers (WhatsApp, Slack, LinkedIn) generally do NOT run JS, so the OG tags
 * in index.html remain the fallback for those — which is why index.html ships a
 * complete, sensible site-level card.
 */

const SITE_NAME = 'Class One Systems'

// The canonical public origin. In the browser we always use the origin the
// visitor is actually on, so preview channels and the *.web.app URL never emit
// a canonical pointing at the production domain (which would de-index them —
// harmless — but also confuses QA on preview links).
const origin = () => window.location.origin

/** Per-route descriptions, keyed by the resolved route path. */
const DESCRIPTIONS = {
  '/': 'Class One Systems supplies electrochemical instrumentation, potentiostats, galvanostats and battery testing systems across India — with application support, software and accessories.',
  '/about': 'Class One Systems is an Indian supplier of electrochemical instrumentation and analytical solutions, partnering with leading global manufacturers.',
  '/product': 'Browse the full Class One Systems catalogue — potentiostats, galvanostats, multi-channel systems, electrodes, cells and electrochemical accessories.',
  '/software': 'Electrochemical measurement and analysis software from Class One Systems — PSTrace, MultiTrace, PSTouch and PSTrace Xpress.',
  '/myos': 'Make Your Own Software — build custom electrochemical measurement applications with the Python, .NET, MATLAB and LabVIEW SDKs.',
  '/resources': 'Manuals, datasheets, application notes and technical resources for Class One Systems instrumentation.',
  '/batteries': 'Battery testing and cycling systems for research and quality control, supplied and supported by Class One Systems.',
  '/contact': 'Contact Class One Systems for quotes, demonstrations and technical support on electrochemical instrumentation.',
  '/news': 'Latest news, events and product announcements from Class One Systems.',
  '/event': 'Conferences, exhibitions and workshops where you can meet the Class One Systems team.',
  '/spectroelectrochemistry': 'Spectroelectrochemistry instrumentation and application kits combining optical spectroscopy with electrochemical control.',
  '/educational-kit': 'Educational electrochemistry kits for teaching laboratories — complete with instrument, electrodes, cells and course material.',
  '/corrosion-package': 'Corrosion measurement packages for linear polarisation, Tafel and electrochemical impedance studies.',
}

const DEFAULT_DESCRIPTION = DESCRIPTIONS['/']

// Routes that must never reach a search index. The admin console and sign-in
// page are also blocked in robots.txt; the noindex tag is the belt-and-braces
// for anything that gets linked directly.
const NOINDEX_PREFIXES = ['/admin', '/login', '/enquiry']

/** Create-or-update a <meta> tag, matched on `name` or `property`. */
function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

/**
 * Apply the head tags for one route.
 *
 * @param {string} pathname  normalised path, e.g. "/product/psl-1030"
 * @param {string} title     the full document title from the route table
 * @param {string} [description] optional override (used by product/news pages
 *                               once their content has loaded)
 */
export function applySeo(pathname, title, description) {
  const noindex = NOINDEX_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/'))
  const desc    = description || DESCRIPTIONS[pathname] || DEFAULT_DESCRIPTION
  const url     = origin() + pathname
  const image   = origin() + '/og-image.png'

  document.title = title

  setMeta('name', 'description', desc)
  setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')

  setMeta('property', 'og:type',        pathname.startsWith('/news/') ? 'article' : 'website')
  setMeta('property', 'og:site_name',   SITE_NAME)
  setMeta('property', 'og:title',       title)
  setMeta('property', 'og:description', desc)
  setMeta('property', 'og:url',         url)
  setMeta('property', 'og:image',       image)

  setMeta('name', 'twitter:card',        'summary_large_image')
  setMeta('name', 'twitter:title',       title)
  setMeta('name', 'twitter:description', desc)
  setMeta('name', 'twitter:image',       image)

  // A noindex page should not advertise a canonical — leaving a stale one from
  // the previous route would point crawlers somewhere unrelated.
  if (noindex) {
    document.head.querySelector('link[rel="canonical"]')?.remove()
  } else {
    setLink('canonical', url)
  }
}
