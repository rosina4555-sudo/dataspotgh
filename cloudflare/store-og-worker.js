// Cloudflare Worker: gives each agent store link its own social preview.
// Link previews on WhatsApp, Facebook and X do not run JavaScript, so the
// static app shell always showed the site-wide title and image. This Worker
// reads the store from the API and rewrites the preview tags in the HTML.
//
// Deploy:
//   1. Cloudflare dashboard -> Workers & Pages -> Create -> Create Worker.
//   2. Paste this file and deploy.
//   3. Worker -> Settings -> Domains & Routes -> Add route:
//        dataspotgh.online/store/*
//   4. Open https://dataspotgh.online/store/<slug> and check the page source.

const ORIGIN = 'https://dataspotgh.onrender.com'
const API = 'https://dataspotgh-api.kingdomdatagh.com'
const SITE = 'https://dataspotgh.online'
const STORE_IMAGE = `${SITE}/og-store.jpg`

async function fetchStore(slug) {
  try {
    const response = await fetch(`${API}/api/stores/${encodeURIComponent(slug)}`, {
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: 300, cacheEverything: true },
    })
    if (!response.ok) return null
    const data = await response.json()
    return data?.store ?? null
  } catch {
    return null
  }
}

async function fetchShell(path) {
  try {
    const response = await fetch(`${ORIGIN}${path}`, { headers: { Accept: 'text/html' } })
    const type = response.headers.get('content-type') ?? ''
    if (!response.ok || !type.includes('text/html')) return null
    return response
  } catch {
    return null
  }
}

export default {
  async fetch(request) {
    const url = new URL(request.url)
    const match = url.pathname.match(/^\/store\/([^/]+)\/?$/)
    if (!match || (request.method !== 'GET' && request.method !== 'HEAD')) {
      return fetch(request)
    }

    const slug = decodeURIComponent(match[1])
    const [store, shell] = await Promise.all([fetchStore(slug), fetchShell(url.pathname)])
    if (!shell) return fetch(request)

    const name = String(store?.name ?? '').trim()
    const seller = String(store?.agentName ?? '').trim()
    const pageUrl = `${SITE}/store/${slug}`

    const title = name
      ? `${name} – Buy Cheap Data Bundles Online | DataSpot GH`
      : 'Buy Data Bundles Online in Ghana | DataSpot GH'
    const description = name
      ? `Buy cheap data bundles from ${name} on DataSpot GH.${seller ? ` Sold by ${seller}.` : ''} Get MTN, Telecel, AirtelTigo and MashUp data bundles and MTN AFA registration. Pay with Mobile Money.`
      : 'Buy cheap data bundles in Ghana from a DataSpot GH agent store. Get MTN, Telecel, AirtelTigo and MashUp data with Mobile Money payment.'
    const imageAlt = name ? `${name} – DataSpot GH agent store` : 'DataSpot GH agent store – buy data bundles in Ghana'

    const setMeta = (selector, attr, value) => ({
      element(el) {
        el.setAttribute(attr, value)
      },
    })

    const transformed = new HTMLRewriter()
      .on('title', {
        element(el) {
          el.setInnerContent(title)
        },
      })
      .on('meta[name="description"]', setMeta('meta[name="description"]', 'content', description))
      .on('meta[property="og:title"]', setMeta('meta[property="og:title"]', 'content', title))
      .on('meta[property="og:description"]', setMeta('meta[property="og:description"]', 'content', description))
      .on('meta[property="og:url"]', setMeta('meta[property="og:url"]', 'content', pageUrl))
      .on('meta[property="og:image"]', setMeta('meta[property="og:image"]', 'content', STORE_IMAGE))
      .on('meta[property="og:image:secure_url"]', setMeta('meta[property="og:image:secure_url"]', 'content', STORE_IMAGE))
      .on('meta[property="og:image:alt"]', setMeta('meta[property="og:image:alt"]', 'content', imageAlt))
      .on('meta[name="twitter:title"]', setMeta('meta[name="twitter:title"]', 'content', title))
      .on('meta[name="twitter:description"]', setMeta('meta[name="twitter:description"]', 'content', description))
      .on('meta[name="twitter:image"]', setMeta('meta[name="twitter:image"]', 'content', STORE_IMAGE))
      .on('meta[name="twitter:image:alt"]', setMeta('meta[name="twitter:image:alt"]', 'content', imageAlt))
      .on('link[rel="canonical"]', setMeta('link[rel="canonical"]', 'href', pageUrl))
      .transform(new Response(shell.body, shell))

    return transformed
  },
}
