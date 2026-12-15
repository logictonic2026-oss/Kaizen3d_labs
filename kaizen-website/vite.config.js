import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createMeshyHandler } from './api/meshy.js'
import { INDEXABLE_PATHS, absoluteUrl } from './src/seo/config.js'
import { renderBody, renderHead } from './src/seo/head.js'
import { activeProductsUrl } from './src/lib/productsQuery.js'

const HEAD = ['<!--seo:head:start-->', '<!--seo:head:end-->']
const BODY = ['<!--seo:body:start-->', '<!--seo:body:end-->']

const between = (html, [start, end], content) => {
  const from = html.indexOf(start)
  const to = html.indexOf(end)
  if (from < 0 || to < 0) throw new Error(`SEO markers ${start} missing from index.html`)
  return html.slice(0, from + start.length) + content + html.slice(to)
}

// Page module behind each static HTML file, so its code chunk can be preloaded with the app
// instead of being fetched only after the app starts (App.jsx loads pages lazily).
const PAGE_MODULE = {
  '/shop': 'Shop', '/products/layer-hello': 'LayerHello', '/custom-bulk': 'CustomBulk', '/about': 'About',
  '/contact': 'ContactUs', '/terms': 'TermsAndConditions', '/privacy': 'PrivacyPolicy', '/refund': 'RefundPolicy',
  '/shipping': 'ShippingPolicy',
}
const pageModule = (path) => PAGE_MODULE[path] ?? (path.startsWith('/collections/') ? 'Collection' : null)

// Gives every public page its own HTML file with the right title, description, preview image,
// structured data and readable text, then writes sitemap.xml. vercel.json routes the pages to them.
function seoPages(env) {
  let outDir = 'dist'
  let isBuild = false
  const pageChunks = new Map() // page module name -> chunk files it needs (its own first)
  return {
    name: 'seo-pages',
    configResolved(config) { outDir = config.build.outDir; isBuild = config.command === 'build' },
    generateBundle(_, bundle) {
      const chunks = Object.values(bundle).filter(c => c.type === 'chunk')
      const entryImports = new Set(chunks.filter(c => c.isEntry).flatMap(c => [c.fileName, ...c.imports]))
      for (const chunk of chunks) {
        const name = chunk.facadeModuleId?.match(/[\\/]src[\\/]pages[\\/](\w+)\.jsx$/)?.[1]
        if (name) pageChunks.set(name, [chunk.fileName, ...chunk.imports.filter(f => !entryImports.has(f))])
      }
    },
    transformIndexHtml(html) {
      // The home page starts its product request with the HTML instead of after the script runs.
      const products = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
        ? `\n    <link rel="preload" as="fetch" crossorigin="anonymous" href="${activeProductsUrl(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY).replace(/&/g, "&amp;")}" />`
        : ''
      return html
        .replace('<!--seo:head-->', `${HEAD[0]}\n    ${renderHead('/')}${products}\n    ${HEAD[1]}`)
        .replace('<!--seo:body-->', `${BODY[0]}${renderBody('/')}${BODY[1]}`)
    },
    closeBundle() {
      if (!isBuild) return
      const base = readFileSync(join(outDir, 'index.html'), 'utf8')
      for (const path of INDEXABLE_PATHS.filter(p => p !== '/')) {
        const preload = (pageChunks.get(pageModule(path)) ?? [])
          .map(file => `\n    <link rel="modulepreload" crossorigin href="/${file}">`).join('')
        let html = between(base, HEAD, `\n    ${renderHead(path)}${preload}\n    `)
        html = between(html, BODY, renderBody(path))
        const file = join(outDir, path, 'index.html')
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, html)
      }
      const today = new Date().toISOString().slice(0, 10)
      const urls = INDEXABLE_PATHS.map(p => `  <url><loc>${absoluteUrl(p)}</loc><lastmod>${today}</lastmod></url>`).join('\n')
      writeFileSync(join(outDir, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const handler = createMeshyHandler({ apiKey: env.MESHY_API_KEY || env.VITE_MESHY_API_KEY })
  return {
    plugins: [react(), seoPages(env), {
      name: 'local-meshy-api',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.split('?')[0] === '/api/meshy') return handler(req, res)
          next()
        })
      },
    }],
  }
})
