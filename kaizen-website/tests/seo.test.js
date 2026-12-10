import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  INDEXABLE_PATHS, LAYERHELLO_FAQ, LAYERHELLO_LAUNCH_PRICE, LAYERHELLO_PATH, PAGES, seoFor, structuredDataFor,
} from '../src/seo/config.js'
import { renderBody, renderHead } from '../src/seo/head.js'

const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
const afterFilesystem = vercel.routes.slice(vercel.routes.findIndex(r => r.handle === 'filesystem') + 1)
const routeFor = (path) => afterFilesystem.find(r => new RegExp(`^${r.src}$`).test(path))

test('every indexable page has a unique title and a description that fits in search results', () => {
  const titles = INDEXABLE_PATHS.map(p => PAGES[p].title)
  assert.equal(new Set(titles).size, titles.length)
  for (const path of INDEXABLE_PATHS) {
    const { title, description } = PAGES[path]
    assert.ok(title.length <= 75, `${path} title is ${title.length} chars`)
    assert.ok(description.length >= 70 && description.length <= 170, `${path} description is ${description.length} chars`)
  }
})

test('vercel serves each indexable page its own HTML file', () => {
  for (const path of INDEXABLE_PATHS.filter(p => p !== '/')) {
    const route = routeFor(path)
    assert.ok(route, `no route for ${path}`)
    assert.equal(path.replace(new RegExp(`^${route.src}$`), route.dest), `${path}/index.html`)
    assert.equal(route.status, undefined)
  }
})

test('app pages still load, and unknown paths get a real 404', () => {
  for (const path of ['/cart', '/checkout', '/order-confirmation', '/track-order', '/invoice', '/design-enquiry',
    '/collections/all', '/collections/new-category', '/products/some-idol', '/admin', '/admin/orders/x']) {
    const route = routeFor(path)
    assert.equal(route.dest, '/index.html', path)
    assert.equal(route.status, undefined, path)
  }
  assert.equal(routeFor('/no-such-page').status, 404)
  assert.equal(routeFor('/products/layer-hello/extra').status, 404)
})

test('sold cards keep redirecting to the LayerHello app', () => {
  const p = vercel.routes.find(r => r.src === '/p/(.*)')
  assert.equal(p.headers.Location, 'https://layerhello.kaizen3dlabs.com/p/$1')
  assert.ok(vercel.routes.indexOf(p) < vercel.routes.findIndex(r => r.handle === 'filesystem'))
})

test('private and unknown pages are noindex; public pages are indexable', () => {
  for (const path of ['/checkout', '/admin/orders', '/products/other', '/design-enquiry', '/nope']) assert.equal(seoFor(path).noindex, true, path)
  for (const path of INDEXABLE_PATHS) assert.equal(seoFor(path).noindex, false, path)
  assert.equal(seoFor('/shop/').path, '/shop')
})

test('LayerHello structured data matches the launch price and claims no ratings', () => {
  const graph = structuredDataFor(LAYERHELLO_PATH)['@graph']
  const product = graph.find(n => n['@type'] === 'Product')
  assert.equal(product.offers.price, String(LAYERHELLO_LAUNCH_PRICE))
  assert.equal(product.offers.priceCurrency, 'INR')
  assert.equal(product.aggregateRating, undefined)
  assert.ok(graph.some(n => n['@type'] === 'BreadcrumbList'))
  assert.ok(PAGES[LAYERHELLO_PATH].description.includes(`₹${LAYERHELLO_LAUNCH_PRICE}`))
})

test('LayerHello copy keeps to the brand rules', () => {
  const text = JSON.stringify(LAYERHELLO_FAQ) + renderBody(LAYERHELLO_PATH)
  for (const word of [/plastic/i, /paper card/i, /old-fashioned/i, /outdated/i]) assert.doesNotMatch(text, word)
})

test('head and body render escaped HTML', () => {
  const head = renderHead(LAYERHELLO_PATH)
  assert.match(head, /<link data-seo rel="canonical" href="https:\/\/kaizen3dlabs.com\/products\/layer-hello" \/>/)
  assert.match(head, /application\/ld\+json/)
  assert.doesNotMatch(renderBody('/terms'), /<h1>Terms & Conditions/)
})
