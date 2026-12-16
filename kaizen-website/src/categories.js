// The shop sells NFC products only (LayerHello). The slug stays 'digital-products' so the
// LayerHello row in the database and the /collections/digital-products URL do not change.
// The idol, gifting and custom categories were retired on 2026-12-16 (vercel.json redirects them to /shop).
export const DEFAULT_CATEGORIES = [
  { slug: 'digital-products', label: 'NFC Products' },
]

export function categorySlug(name) {
  return name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function categoryLabel(slug) {
  return DEFAULT_CATEGORIES.find(category => category.slug === slug)?.label
    ?? slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

export function catalogCategories(slugs) {
  const builtIn = new Set(DEFAULT_CATEGORIES.map(category => category.slug))
  const custom = [...new Set(slugs)].filter(slug => slug && slug !== 'all' && !builtIn.has(slug))
    .map(slug => ({ slug, label: categoryLabel(slug) }))
    .sort((left, right) => left.label.localeCompare(right.label))
  return [...DEFAULT_CATEGORIES, ...custom]
}