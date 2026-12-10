// Search and share metadata for every public page, in one place.
// Used in the browser (useSeo) and at build time (vite.config.js writes one HTML file per page,
// so Google, WhatsApp, Instagram and LinkedIn see the right title, description and preview image
// without running JavaScript). Plain JS only: no JSX, no browser APIs.

import { DEFAULT_CATEGORIES } from '../categories.js'
import { LAYERHELLO_SLUG, LAYERHELLO_LOGO_PRICE, LAYERHELLO_CARD_MM } from '../../supabase/functions/_shared/layerhello.js'

export const SITE_URL = 'https://kaizen3dlabs.com'
export const SITE_NAME = 'Kaizen 3D Labs'

// Keep in step with the product row in Supabase: the page shows the database price,
// while search results and link previews use these. Change both when the launch offer ends.
export const LAYERHELLO_LAUNCH_PRICE = 489
export const LAYERHELLO_ORIGINAL_PRICE = 1089
export const LAYERHELLO_PATH = `/products/${LAYERHELLO_SLUG}`

const BUSINESS = {
  email: 'orders@kaizen3dlabs.com',
  phone: '+91 73391 73312',
  instagram: 'https://www.instagram.com/kaizen3d_labs/',
}

const DEFAULT_IMAGE = '/layerhello/layerhello-in-use.jpg'

// ── LayerHello copy shown on the product page and in its static HTML ─────────────
// Pitch: a personalised digital card. Never knock paper cards, never name other brands.

export const LAYERHELLO_STEPS = [
  ['Design it here', 'Pick a design, card and letter colours, the name to print and, if you like, your logo.'],
  ['We print it for you', 'Your card is printed layer by layer in our lab in Hosur, Tamil Nadu, and shipped free across India.'],
  ['Tap to set it up', 'Tap the new card on your phone to claim it and build your profile. Then share it with a tap or a scan.'],
]

export const LAYERHELLO_AUDIENCE = [
  ['Founders', 'Your company, what you are building and how to reach you, in one tap.'],
  ['Freelancers', 'Show your best projects with links, so a new client sees your work on the spot.'],
  ['Creators', 'Your channels and your latest work, without spelling out handles.'],
  ['Professionals', 'Your role, your bio and your contact, saved to their phone in one click.'],
  ['Businesses', 'Your shop or service, your location and your links for every customer you meet.'],
]

// [question, answer, optional [link text, path]]
export const LAYERHELLO_FAQ = [
  ['How does LayerHello work?',
    'There is an NFC chip inside the card and a QR code printed on it. Tap the card on a phone, or scan the QR code, and your LayerHello profile opens in the browser. Nobody needs an app.'],
  ['Which phones can read it?',
    'Most Android phones with NFC switched on, and iPhone XR or newer, open your profile with a tap. Any phone camera can scan the QR code, so it works for everyone you meet.'],
  ['What is on my profile?',
    'Your name, role and bio, how to reach you, and Featured work: your projects with links. Pick a profile type (Professional, Founder, Creator, Freelancer or Business) and switch it whenever you like on the same card.'],
  ['Can I change my details later?',
    'Yes. Edit your profile any time from your card\'s admin page, protected by your PIN. The printed card stays the same.'],
  ['How much does it cost? Is there a yearly fee?',
    `₹${LAYERHELLO_LAUNCH_PRICE} for the first 100 customers, then ₹${LAYERHELLO_ORIGINAL_PRICE}. You pay once: no subscription and no yearly fee. Adding your logo is ₹${LAYERHELLO_LOGO_PRICE} per card. Shipping is free across India.`],
  ['What can I customise?',
    `Three designs (Stripes, Wave and Line), card colours in red, black, white and blue, the letter colour, your name in capital letters, and an optional logo printed above your name. The card is ${LAYERHELLO_CARD_MM.width} × ${LAYERHELLO_CARD_MM.height} mm, about the size of a visiting card.`],
  ['How long does delivery take?',
    'Every card is made to order in our Hosur lab. Free standard shipping takes 2 to 6 business days after dispatch in most of India.',
    ['Read the Shipping Policy', '/shipping']],
  ['Can I order cards for my team or an event?',
    'Yes. Send a request through Custom & Bulk and we will quote for LayerHello cards for your team or clients.',
    ['Go to Custom & Bulk', '/custom-bulk']],
]

// ── Pages ──────────────────────────────────────────────────────────────────────

const COLLECTION_SEO = {
  'car-dashboard-idol': ['3D Printed Car Dashboard Idols', 'Lightweight, durable car dashboard idols, precision 3D printed in our Hosur lab. Free shipping across India.'],
  'divine-idols': ['3D Printed Divine Idols for Your Home Temple', 'Detailed 3D printed idols for your puja space, made in our Hosur lab. Free shipping across India.'],
  'gifting-elements': ['3D Printed Gifts: Kumkum Holders, Stands & More', 'Unique 3D printed gifts for every occasion and festival, from kumkum holders to decorative stands. Free shipping across India.'],
  'custom-products': ['Custom 3D Printed Products', 'Have a design in mind? We 3D print prototypes, personalised gifts and custom parts. Made in our Hosur lab.'],
  'digital-products': ['Digital Products: LayerHello Personalised Visiting Card', 'LayerHello is a personalised card with your name on it: one tap, or a scan of its QR code, shares your details and your work.'],
}

export const PAGES = {
  '/': {
    title: 'Kaizen 3D Labs | 3D Printed Gifts, Idols & LayerHello NFC Cards',
    description: '3D printed idols, gifts and LayerHello, the personalised NFC visiting card that shares your details and your work in one tap. Made in Hosur. Free shipping across India.',
  },
  [LAYERHELLO_PATH]: {
    title: 'LayerHello Personalised NFC Visiting Card | Kaizen 3D Labs',
    description: `Your name on the card, your profile behind it. Tap or scan to share your details and your work. No app, no yearly fee. ₹${LAYERHELLO_LAUNCH_PRICE} launch price, free shipping in India.`,
    image: DEFAULT_IMAGE,
    type: 'product',
  },
  '/shop': {
    title: 'Shop 3D Printed Products & LayerHello Cards | Kaizen 3D Labs',
    description: 'Shop 3D printed idols, gifts and LayerHello personalised NFC visiting cards. Designed and printed in Hosur, Tamil Nadu. Free shipping across India.',
  },
  ...Object.fromEntries(DEFAULT_CATEGORIES.map(({ slug }) => [`/collections/${slug}`, {
    title: `${COLLECTION_SEO[slug][0]} | Kaizen 3D Labs`,
    description: COLLECTION_SEO[slug][1],
  }])),
  '/custom-bulk': {
    title: 'Custom 3D Printing, Bulk & Corporate Orders | Kaizen 3D Labs',
    description: 'Custom 3D printing, bulk orders and corporate gifting, including LayerHello cards for your team or clients. Send your idea and get a quote from our Hosur lab.',
  },
  '/about': {
    title: 'About Kaizen 3D Labs | 3D Design & Printing Studio, Hosur',
    description: 'Kaizen 3D Labs is a 3D design and printing studio in Hosur, Tamil Nadu, and the maker of LayerHello personalised NFC visiting cards.',
  },
  '/contact': {
    title: 'Contact Kaizen 3D Labs | Email, Phone & WhatsApp',
    description: 'Questions about an order, a custom print or LayerHello cards? Reach Kaizen 3D Labs by email, phone or WhatsApp.',
  },
  '/terms': { title: 'Terms & Conditions | Kaizen 3D Labs', description: 'Terms and conditions for orders placed with Kaizen 3D Labs, including LayerHello cards, custom prints and payments.' },
  '/privacy': { title: 'Privacy Policy | Kaizen 3D Labs', description: 'How Kaizen 3D Labs collects, uses and protects your personal information when you browse, order or contact us.' },
  '/refund': { title: 'Refund & Cancellation Policy | Kaizen 3D Labs', description: 'Refunds, replacements and cancellations for Kaizen 3D Labs orders, including damaged items and personalised prints.' },
  '/shipping': { title: 'Shipping Policy | Kaizen 3D Labs', description: 'Free standard shipping across India. Delivery times, priority shipping and tracking for Kaizen 3D Labs orders.' },
}

// Pages that exist but must stay out of search results.
const NOINDEX_PREFIXES = ['/admin', '/cart', '/checkout', '/order-confirmation', '/track-order', '/invoice', '/design-enquiry', '/products/']

const NOT_FOUND = { title: 'Page not found | Kaizen 3D Labs', description: PAGES['/'].description, noindex: true }

/** Metadata for a path. Unknown paths get a noindex "not found" entry. */
export function seoFor(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const page = PAGES[path]
  if (page) return { ...page, path, image: page.image ?? DEFAULT_IMAGE, type: page.type ?? 'website', noindex: false }
  const noindex = NOINDEX_PREFIXES.some(prefix => path === prefix || path.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`))
  return noindex
    ? { ...PAGES['/'], title: SITE_NAME, path, image: DEFAULT_IMAGE, type: 'website', noindex: true }
    : { ...NOT_FOUND, path, image: DEFAULT_IMAGE, type: 'website' }
}

/** Paths that get their own static HTML and a sitemap entry. */
export const INDEXABLE_PATHS = Object.keys(PAGES)

export const absoluteUrl = (path) => `${SITE_URL}${path === '/' ? '/' : path}`

// ── Structured data (JSON-LD) ──────────────────────────────────────────────────

const organization = () => ({
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: absoluteUrl('/kaizen-logo-512.png'),
  email: BUSINESS.email,
  telephone: BUSINESS.phone,
  address: { '@type': 'PostalAddress', addressLocality: 'Hosur', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
  sameAs: [BUSINESS.instagram],
})

const layerHelloProduct = () => ({
  '@type': 'Product',
  '@id': `${absoluteUrl(LAYERHELLO_PATH)}#product`,
  name: 'LayerHello personalised NFC visiting card',
  description: 'A 3D printed card with your name on it, an NFC chip inside and a QR code printed on it. A tap or a scan opens your profile: your role, bio, contact and your projects with links. One-time payment, no yearly fee.',
  sku: LAYERHELLO_SLUG,
  brand: { '@type': 'Brand', name: 'LayerHello' },
  manufacturer: { '@id': `${SITE_URL}/#organization` },
  image: ['layerhello-in-use', 'design-wave', 'design-line', 'design-stripes'].map(f => absoluteUrl(`/layerhello/${f}.jpg`)),
  offers: {
    '@type': 'Offer',
    url: absoluteUrl(LAYERHELLO_PATH),
    price: String(LAYERHELLO_LAUNCH_PRICE),
    priceCurrency: 'INR',
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
    seller: { '@id': `${SITE_URL}/#organization` },
    shippingDetails: {
      '@type': 'OfferShippingDetails',
      shippingRate: { '@type': 'MonetaryAmount', value: '0', currency: 'INR' },
      shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
    },
  },
})

const breadcrumb = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absoluteUrl(path) })),
})

/** JSON-LD graph for a path, or null. */
export function structuredDataFor(path) {
  const graph = [organization()]
  if (path === '/') graph.push({ '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: SITE_NAME, url: `${SITE_URL}/`, publisher: { '@id': `${SITE_URL}/#organization` } })
  if (path === LAYERHELLO_PATH) {
    graph.push(layerHelloProduct(), breadcrumb([['Shop', '/shop'], ['Digital Products', '/collections/digital-products'], ['LayerHello', LAYERHELLO_PATH]]))
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}
