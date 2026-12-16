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

// ── Page shell written into each HTML file ───────────────────────────────────────
// The browser paints this before the JavaScript arrives, then React replaces it with the
// same-looking page. It is also the readable text for crawlers that do not run JavaScript.
// The navbar and the home hero copy Navbar.jsx and Hero.jsx markup: keep them in step.

const NAV_LINKS = [
  ['LayerHello', LAYERHELLO_PATH],
  ['Shop', '/shop'],
  ['Custom & Bulk', '/custom-bulk'],
  ['About', '/about'],
]

const CART_ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>'

const navbarShell = () => `<div class="bg-grid shell-public" aria-hidden="true"></div><nav class="navbar shell-public"><div class="navbar__inner">` +
  `<a href="/" class="navbar__logo"><img src="/kaizen-logo-nav.png" alt="Kaizen 3D Labs" width="40" height="40" style="height:40px;width:40px;object-fit:cover;object-position:top;display:block" /><span class="navbar__logo-text">KAIZEN <span>3D LABS</span></span></a>` +
  `<nav class="navbar__nav" aria-label="Primary navigation">${NAV_LINKS.map(([name, href]) => `<a href="${href}" class="navbar__link">${esc(name)}</a>`).join('')}</nav>` +
  `<div class="navbar__mobile-controls"><a href="/cart" class="navbar__cart-btn" aria-label="Open cart">${CART_ICON}</a><span class="navbar__menu-btn" aria-hidden="true"><span></span><span></span><span></span></span></div>` +
  `</div></nav>`

const heroShell = () => `<div class="min-h-screen text-white shell-home"><section class="hero" id="home" style="display:flex;flex-direction:column;justify-content:center;min-height:80vh;padding:6rem 2rem 2rem">` +
  `<div class="glow-dot glow-dot--blue" style="top:10%;right:5%;opacity:0.6"></div><div class="glow-dot glow-dot--blue" style="bottom:10%;left:5%;opacity:0.3"></div>` +
  `<div class="container" style="width:100%;display:grid;grid-template-columns:repeat(auto-fit, minmax(min(300px, 100%), 1fr));gap:3rem;align-items:center">` +
  `<div class="hero__content" style="text-align:left;margin:0;padding:0">` +
  `<div class="hero__tag tag" style="margin:0 0 1rem 0">Kaizen 3D Labs</div>` +
  `<h1 class="hero__headline" style="font-size:clamp(2.5rem, 5vw, 4rem);line-height:1.1;margin-bottom:1.5rem">Find something<br /><em style="color:var(--kaizen-blue);font-style:normal">worth keeping.</em></h1>` +
  `<p class="hero__sub" style="font-size:1.25rem;color:var(--silver-grey);max-width:400px;margin-bottom:2.5rem">Personalised cards with your name on them. One tap shares your details and your work. Designed and 3D printed in our own lab.</p>` +
  `<div class="hero__actions" style="display:flex;gap:1.5rem;align-items:center;justify-content:flex-start">` +
  `<a href="/shop" class="btn btn--primary">Shop Products<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8H13M13 8L9 4M13 8L9 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` +
  `<a href="/shop" style="color:var(--warm-white);font-weight:600;text-decoration:none;border-bottom:1px solid var(--kaizen-blue);padding-bottom:0.25rem">Explore Collections</a>` +
  `</div></div>` +
  `<div class="hero__visual" style="position:relative;width:100%;max-width:440px;justify-self:center;height:auto;display:block"><div style="position:relative;width:100%;aspect-ratio:4/5;border-radius:16px;overflow:hidden;background:#16181d;border:1px solid rgba(255,255,255,0.08)" aria-busy="true" aria-label="Loading new launches"></div></div>` +
  `</div></section></div>`

// Text-only pages: kept in the HTML for crawlers but not shown, so it never flashes before the
// real page; .shell-text in index.css shows it only if the app has not started after a few seconds.
const wrap = (inner) =>
  `<main class="shell-text" style="max-width:760px;margin:0 auto;padding:110px 1.5rem 4rem;color:var(--warm-white,#F7F6F2);line-height:1.6">${inner}</main>`

const list = (items) => `<ul>${items.map(([t, d]) => `<li><strong>${esc(t)}.</strong> ${esc(d)}</li>`).join('')}</ul>`

const NAV = `<p><a href="${LAYERHELLO_PATH}">LayerHello personalised NFC visiting card</a> · <a href="/shop">Shop</a> · <a href="/custom-bulk">Custom &amp; Bulk</a> · <a href="/about">About</a> · <a href="/contact">Contact</a></p>`

function pageText(meta) {
  if (meta.path === LAYERHELLO_PATH) {
    return wrap(`
<nav aria-label="Breadcrumb"><a href="/shop">Shop</a> / <a href="/collections/digital-products">NFC Products</a> / LayerHello</nav>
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

export function renderBody(path) {
  const meta = seoFor(path)
  // The home HTML is also served for cart, checkout, admin and unknown paths; the inline
  // script in index.html hides the hero (and the navbar on admin/invoice) there.
  if (meta.path === '/') return navbarShell() + heroShell()
  return navbarShell() + pageText(meta)
}
