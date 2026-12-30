// Renders the public pages to static HTML after `vite build`.
// Crawlers that do not run JavaScript can then read the real page content.
// Needs a Chromium/Chrome browser. Set CHROME_PATH to point to one.
// If no browser is found, the script leaves the normal single-page build as is.

import { createServer } from 'node:http'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = join(rootDir, 'dist')

const routes = ['/', '/about', '/signup']

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

function findChrome() {
  const fromEnv = [process.env.CHROME_PATH, process.env.PUPPETEER_EXECUTABLE_PATH].filter(Boolean)
  for (const candidate of fromEnv) {
    if (existsSync(candidate)) return candidate
  }

  const home = process.env.HOME || process.env.USERPROFILE || ''
  const cacheRoots = [
    join(home, '.cache', 'puppeteer', 'chrome'),
    join(home, '.cache', 'ms-playwright'),
    join(home, 'AppData', 'Local', 'ms-playwright'),
  ]
  const relativeNames = [
    ['chrome-linux64', 'chrome'],
    ['chrome', 'chrome'],
    ['chrome-win64', 'chrome.exe'],
    ['chrome-win', 'chrome.exe'],
    ['chrome-mac', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'],
    ['headless_shell', 'headless_shell'],
  ]

  for (const cacheRoot of cacheRoots) {
    if (!cacheRoot || !existsSync(cacheRoot)) continue
    const versions = readdirSync(cacheRoot).sort().reverse()
    for (const version of versions) {
      const base = join(cacheRoot, version)
      if (!statSync(base).isDirectory()) continue
      for (const parts of relativeNames) {
        const candidate = join(base, ...parts)
        if (existsSync(candidate)) return candidate
      }
    }
  }

  const systemPaths = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/snap/bin/chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ]
  for (const candidate of systemPaths) {
    if (existsSync(candidate)) return candidate
  }
  return ''
}

function startStaticServer() {
  return new Promise((resolveStart) => {
    const server = createServer((req, res) => {
      try {
        const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
        const safePath = resolve(distDir, `.${urlPath}`)
        if (!safePath.startsWith(distDir)) {
          res.writeHead(403)
          res.end('Forbidden')
          return
        }
        let filePath = safePath
        if (existsSync(filePath) && statSync(filePath).isDirectory()) {
          filePath = join(filePath, 'index.html')
        }
        if (!existsSync(filePath)) {
          // Single-page fallback, same as the production server.
          filePath = join(distDir, 'index.html')
        }
        const ext = extname(filePath).toLowerCase()
        res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' })
        res.end(readFileSync(filePath))
      } catch {
        res.writeHead(500)
        res.end('Server error')
      }
    })
    server.listen(0, '127.0.0.1', () => resolveStart(server))
  })
}

async function main() {
  if (!existsSync(join(distDir, 'index.html'))) {
    console.error('prerender: dist/index.html is missing. Run vite build first.')
    process.exit(1)
  }

  const chromePath = findChrome()
  if (!chromePath) {
    console.warn('prerender: no Chrome/Chromium found. Skipping prerender.')
    console.warn('prerender: set CHROME_PATH to a browser path to enable it.')
    return
  }

  const server = await startStaticServer()
  const port = server.address().port
  const baseUrl = `http://127.0.0.1:${port}`
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  })

  try {
    for (const route of routes) {
      const page = await browser.newPage()
      await page.setViewport({ width: 1280, height: 900 })
      // Keep the seller popup out of the static HTML.
      await page.evaluateOnNewDocument(() => {
        try {
          window.localStorage.setItem('dataspot_seller_popup_last_shown', String(Date.now()))
        } catch {
          // Ignore storage errors.
        }
      })
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle2', timeout: 30000 })
      // Wait for the boot screen to leave so it is not saved in the HTML.
      await page
        .waitForFunction(() => !document.getElementById('boot'), { timeout: 6000 })
        .catch(() => {})
      await new Promise((done) => setTimeout(done, 300))

      const html = await page.content()
      const outFile = route === '/' ? join(distDir, 'index.html') : join(distDir, route.slice(1), 'index.html')
      mkdirSync(dirname(outFile), { recursive: true })
      writeFileSync(outFile, html)
      console.log(`prerender: saved ${route === '/' ? '/index.html' : `${route}/index.html`}`)
      await page.close()
    }
  } finally {
    await browser.close()
    server.close()
  }
}

main().catch((error) => {
  console.error('prerender failed:', error)
  process.exit(1)
})
