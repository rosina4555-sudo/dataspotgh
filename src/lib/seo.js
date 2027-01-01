// Shared SEO helpers for page titles, meta tags and social share data.
export const SITE_URL = 'https://dataspotgh.online'
export const SITE_NAME = 'DataSpot GH'
export const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`
export const STORE_IMAGE = `${SITE_URL}/og-store.jpg`

export const DEFAULT_TITLE =
  'Cheap Data Bundles in Ghana – MTN, Telecel, AirtelTigo, MashUp | DataSpot GH'
export const DEFAULT_DESCRIPTION =
  'Buy cheap data bundles in Ghana in minutes. Get MTN data, MTN Express, Telecel data, AirtelTigo data, MashUp data and MTN AFA registration. Pay with Mobile Money. No account needed. Instant delivery.'

function setMeta(selector, attr, key, content) {
  if (typeof document === 'undefined') return
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setLink(selector, rel, href) {
  if (typeof document === 'undefined') return
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function applySeo(options = {}) {
  const {
    title = DEFAULT_TITLE,
    description = DEFAULT_DESCRIPTION,
    path = '/',
    image = DEFAULT_IMAGE,
    imageAlt = 'DataSpot GH logo – cheap data bundles in Ghana',
    noindex = false,
    type = 'website',
  } = options

  if (typeof document === 'undefined') return

  const url = path.startsWith('http') ? path : `${SITE_URL}${path}`
  const robots = noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'

  document.title = title

  setMeta('meta[name="description"]', 'name', 'description', description)
  setMeta('meta[name="robots"]', 'name', 'robots', robots)

  setMeta('meta[property="og:title"]', 'property', 'og:title', title)
  setMeta('meta[property="og:description"]', 'property', 'og:description', description)
  setMeta('meta[property="og:url"]', 'property', 'og:url', url)
  setMeta('meta[property="og:image"]', 'property', 'og:image', image)
  setMeta('meta[property="og:image:secure_url"]', 'property', 'og:image:secure_url', image)
  setMeta('meta[property="og:type"]', 'property', 'og:type', type)
  setMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', imageAlt)

  setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image')
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title)
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description)
  setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', image)
  setMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', imageAlt)

  setLink('link[rel="canonical"]', 'canonical', url)
}

export function applyRouteSeo(route) {
  const meta = route.meta?.seo ?? {}
  const path = route.path === '/' ? '/' : route.path.replace(/\/+$/, '')
  applySeo({
    title: meta.title ?? DEFAULT_TITLE,
    description: meta.description ?? DEFAULT_DESCRIPTION,
    path,
    noindex: route.matched.some((record) => record.meta?.noindex) || Boolean(route.meta?.noindex),
    type: meta.type ?? 'website',
    image: meta.image ?? DEFAULT_IMAGE,
    imageAlt: meta.imageAlt ?? 'DataSpot GH logo – cheap data bundles in Ghana',
  })
}
