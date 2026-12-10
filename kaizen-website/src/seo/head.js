// Turns the metadata in config.js into head tags (and, at build time, readable page text).
// Every managed tag carries data-seo so the browser can update it in place on navigation.

import {
  SITE_NAME, LAYERHELLO_PATH, LAYERHELLO_LAUNCH_PRICE, LAYERHELLO_ORIGINAL_PRICE,
  LAYERHELLO_STEPS, LAYERHELLO_AUDIENCE, LAYERHELLO_FAQ, absoluteUrl, seoFor, structuredDataFor,
} from './config.js'

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** [tag, attributes] pairs for a path, title excluded. */
export function headTagList(meta) {
  const url = absoluteUrl(meta.path)
  const image = absoluteUrl(meta.image)
  return [
    ['meta', { name: 'description', content: meta.description }],
    ['meta', { name: 'robots', content: meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large' }],
    ['link', { rel: 'canonical', href: url }],
    ['meta', { property: 'og:site_name', content: SITE_NAME }],
    ['meta', { property: 'og:locale', content: 'en_IN' }],
    ['meta', { property: 'og:type', content: meta.type }],
    ['meta', { property: 'og:title', content: meta.title }],
    ['meta', { property: 'og:description', content: meta.description }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { property: 'og:image', content: image }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:title', content: meta.title }],
    ['meta', { name: 'twitter:description', content: meta.description }],
    ['meta', { name: 'twitter:image', content: image }],
  ]
}

/** The full managed head as an HTML string (build time). */
export function renderHead(path) {
  const meta = seoFor(path)
  const tags = headTagList(meta).map(([tag, attrs]) =>
    `<${tag} data-seo ${Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')} />`)
  const jsonLd = JSON.stringify(structuredDataFor(meta.path)).replace(/</g, '\\u003c')
  return [
    `<title>${esc(meta.title)}</title>`,
    ...tags,
    `<script type="application/ld+json" data-seo>${jsonLd}</script>`,
  ].join('\n    ')
}

// ── Readable page text for crawlers that do not run JavaScript ───────────────────
// React replaces it as soon as the app starts. It only repeats what the page itself says.

const wrap = (inner) =>
  `<main style="max-width:760px;margin:0 auto;padding:110px 1.5rem 4rem;color:var(--warm-white,#F7F6F2);line-height:1.6">${inner}</main>`

const list = (items) => `<ul>${items.map(([t, d]) => `<li><strong>${esc(t)}.</strong> ${esc(d)}</li>`).join('')}</ul>`

const NAV = `<p><a href="${LAYERHELLO_PATH}">LayerHello personalised NFC visiting card</a> · <a href="/shop">Shop</a> · <a href="/custom-bulk">Custom &amp; Bulk</a> · <a href="/about">About</a> · <a href="/contact">Contact</a></p>`

export function renderBody(path) {
  const meta = seoFor(path)
  if (meta.path === LAYERHELLO_PATH) {
    return wrap(`
<nav aria-label="Breadcrumb"><a href="/shop">Shop</a> / <a href="/collections/digital-products">Digital Products</a> / LayerHello</nav>
<h1>LayerHello: personalised digital visiting card</h1>
<p><strong>₹${LAYERHELLO_LAUNCH_PRICE}</strong> launch offer for the first 100 customers (then ₹${LAYERHELLO_ORIGINAL_PRICE}). One-time payment, no yearly fee, free shipping across India.</p>
<p>Your name on the card, your profile behind it. One tap shares your details and the work you are proud of, so nobody has to wait while you dig through your phone.</p>
<h2>How it works</h2>${list(LAYERHELLO_STEPS)}
<h2>Made for</h2>${list(LAYERHELLO_AUDIENCE)}
<h2>Questions</h2>${LAYERHELLO_FAQ.map(([q, a, link]) => `<h3>${esc(q)}</h3><p>${esc(a)}${link ? ` <a href="${link[1]}">${esc(link[0])}</a>` : ''}</p>`).join('')}
${NAV}`)
  }
  return wrap(`<h1>${esc(meta.title.split(' | ')[0])}</h1><p>${esc(meta.description)}</p>${NAV}`)
}
