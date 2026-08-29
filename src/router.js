import { lazy } from 'react'
import { normalizePath } from './utils'
import { HomePage }               from './pages/HomePage'
import { AboutPage }              from './pages/AboutPage'
import { ProductsPage }           from './pages/ProductsPage'
import { ProductDetailPage }      from './pages/ProductDetailPage'
import { CategoryPage }           from './pages/CategoryPage'
import { SoftwarePage }           from './pages/SoftwarePage'
import { MyosPage }               from './pages/MyosPage'
import { SoftwareDetailPage }     from './pages/SoftwareDetailPage'
import { ResourcesPage }          from './pages/ResourcesPage'
import { ApplicationDetailPage }  from './pages/ApplicationDetailPage'
import { BatteriesPage }          from './pages/BatteriesPage'
import { ContactPage }            from './pages/ContactPage'
import { NewsPage }               from './pages/NewsPage'
import { NewsPostPage }           from './pages/NewsPostPage'
import { EventPage }              from './pages/EventPage'
import { EnquiryPage }            from './pages/EnquiryPage'
import { LoginPage }              from './pages/LoginPage'

import { NotFoundPage }           from './pages/NotFoundPage'

// The admin console is roughly a third of the source but is only ever opened
// by a handful of staff. Loading it lazily keeps it out of the bundle every
// public visitor downloads; NewApp renders these behind a <Suspense>.
const AdminDashboardPage   = lazy(() => import('./pages/AdminDashboardPage').then(m => ({ default: m.AdminDashboardPage })))
const AdminProductsPage    = lazy(() => import('./pages/AdminProductsPage').then(m => ({ default: m.AdminProductsPage })))
const AdminSiteManagerPage = lazy(() => import('./pages/AdminSiteManagerPage').then(m => ({ default: m.AdminSiteManagerPage })))
const AdminNewsPage        = lazy(() => import('./pages/AdminNewsPage').then(m => ({ default: m.AdminNewsPage })))
const AdminRecoveryPage    = lazy(() => import('./pages/AdminRecoveryPage').then(m => ({ default: m.AdminRecoveryPage })))
const AdminAdminsPage      = lazy(() => import('./pages/AdminAdminsPage').then(m => ({ default: m.AdminAdminsPage })))
const AdminAccountPage     = lazy(() => import('./pages/AdminAccountPage').then(m => ({ default: m.AdminAccountPage })))
const AdminEnquiriesPage   = lazy(() => import('./pages/AdminEnquiriesPage').then(m => ({ default: m.AdminEnquiriesPage })))

const categoryRoutes = [
  'single-channel-electrochemical',
  'multi-channel-electrochemical',
  'electrochemical-development-kit',
  'application-kits',
  'corrtest',
  'tob',
  'nano-technology',
  'electrodes',
  'glass-cell',
]

const softwareDetailRoutes = ['ps-trace', 'multitrace-2', 'pstouch-2', 'pstrace-xpress-2']

// Category slugs that resolve to a CategoryPage. Seeded with the built-in
// categories; the taxonomy provider registers admin-created ones at runtime so
// new category pages resolve without a code change.
let dynamicCategorySlugs = new Set(categoryRoutes)
export function registerCategorySlugs(slugs) {
  dynamicCategorySlugs = new Set([...categoryRoutes, ...(slugs || [])])
}

/**
 * Decode one path segment back into the raw slug stored in Firestore.
 *
 * Several catalog slugs contain spaces and brackets — e.g.
 * "CS2350M Bipotentiostat(2-channel, with EIS)" — so the browser percent-
 * encodes them in location.pathname. The Firestore lookup matches the slug
 * field exactly, so the segment has to be decoded before it is handed on or
 * the product is simply never found.
 *
 * A malformed escape (a stray "%") makes decodeURIComponent throw; fall back
 * to the raw segment so a hand-typed URL degrades to a 404 page rather than
 * taking the whole app down.
 */
function decodeSegment(segment) {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

export function resolveRoute(pathname) {
  const path = normalizePath(pathname)

  if (path === '/') return { title: 'ClassOne Systems', component: HomePage }
  if (path === '/about') return { title: 'About Us — ClassOne Systems', component: AboutPage }
  if (path === '/product') return { title: 'Products — ClassOne Systems', component: ProductsPage }
  if (path === '/software') return { title: 'Software — ClassOne Systems', component: SoftwarePage }
  if (path === '/myos' || path === '/myos/') return { title: 'MYOS — Make Your Own Software — ClassOne Systems', component: MyosPage }
  if (path === '/resources') return { title: 'Resources — ClassOne Systems', component: ResourcesPage }
  if (path === '/batteries') return { title: 'Batteries — ClassOne Systems', component: BatteriesPage }
  if (path === '/contact' || path === '/contact/') return { title: 'Contact — ClassOne Systems', component: ContactPage }
  if (path === '/news') return { title: 'News — ClassOne Systems', component: NewsPage }
  if (path.startsWith('/news/')) {
    const slug = decodeSegment(path.replace(/^\/news\//, '').replace(/\/$/, ''))
    return { title: 'News — ClassOne Systems', component: NewsPostPage, pageProps: { slug } }
  }
  if (path === '/event' || path === '/event/') return { title: 'Event — ClassOne Systems', component: EventPage }
  if (path === '/enquiry' || path === '/enquiry/') return { title: 'Enquiry — ClassOne Systems', component: EnquiryPage }
  if (path === '/login' || path === '/login/') return { title: 'Admin Sign In — ClassOne Systems', component: LoginPage }
  if (path === '/admin' || path === '/admin/') return { title: 'Admin Dashboard — ClassOne Systems', component: AdminDashboardPage }
  if (path === '/admin/products' || path === '/admin/products/') return { title: 'Manage Products — ClassOne Systems', component: AdminProductsPage }
  if (path === '/admin/site' || path === '/admin/site/') return { title: 'Site Manager — ClassOne Systems', component: AdminSiteManagerPage }
  // Old standalone carousel route → Site Manager (carousel tab) for back-compat.
  if (path === '/admin/carousel' || path === '/admin/carousel/') return { title: 'Site Manager — ClassOne Systems', component: AdminSiteManagerPage, pageProps: { tab: 'carousel' } }
  if (path === '/admin/news' || path === '/admin/news/') return { title: 'News Manager — ClassOne Systems', component: AdminNewsPage }
  if (path === '/admin/recovery' || path === '/admin/recovery/') return { title: 'Recovery — ClassOne Systems', component: AdminRecoveryPage }
  if (path === '/admin/admins' || path === '/admin/admins/') return { title: 'Admins — ClassOne Systems', component: AdminAdminsPage }
  if (path === '/admin/account' || path === '/admin/account/') return { title: 'Account — ClassOne Systems', component: AdminAccountPage }
  if (path === '/admin/enquiries' || path === '/admin/enquiries/') return { title: 'Enquiries — ClassOne Systems', component: AdminEnquiriesPage }

  // Application detail pages
  if (path === '/spectroelectrochemistry' || path === '/spectroelectrochemistry/') {
    return { title: 'Spectroelectrochemistry — ClassOne Systems', component: ApplicationDetailPage, pageProps: { pageKey: 'spectroelectrochemistry' } }
  }
  if (path === '/educational-kit' || path === '/educational-kit/') {
    return { title: 'Educational Kit — ClassOne Systems', component: ApplicationDetailPage, pageProps: { pageKey: 'educationalKit' } }
  }
  if (path === '/corrosion-package' || path === '/corrosion-package/') {
    return { title: 'Corrosion Package — ClassOne Systems', component: ApplicationDetailPage, pageProps: { pageKey: 'corrosionPackage' } }
  }

  // Software detail pages
  for (const slug of softwareDetailRoutes) {
    if (path === `/${slug}` || path === `/${slug}/`) {
      return { title: `Software — ClassOne Systems`, component: SoftwareDetailPage, pageProps: { slug } }
    }
  }

  // Category pages (built-in + admin-created, registered at runtime).
  // Compared against the decoded path so an admin-created slug containing a
  // space still resolves, the same way product slugs do.
  const decodedPath = decodeSegment(path)
  for (const key of dynamicCategorySlugs) {
    if (decodedPath === `/${key}` || decodedPath === `/${key}/`) {
      return { title: `Products — ClassOne Systems`, component: CategoryPage, pageProps: { categoryKey: key } }
    }
  }

  // Product detail pages — slug is the last path segment (matches the DB key)
  if (path.startsWith('/product/')) {
    const slug = decodeSegment(path.replace(/^\/product\//, '').replace(/\/$/, ''))
    return { title: 'Product — ClassOne Systems', component: ProductDetailPage, pageProps: { slug } }
  }

  return { title: 'Page Not Found — ClassOne Systems', component: NotFoundPage }
}
