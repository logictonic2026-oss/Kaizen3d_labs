export const DEFAULT_CATEGORIES = [
  { slug: 'car-dashboard-idol', label: 'Car Dashboard Idol' },
  { slug: 'divine-idols', label: 'Divine Idols' },
  { slug: 'gifting-elements', label: 'Gifting Elements' },
  { slug: 'custom-products', label: 'Custom Products' },
  { slug: 'digital-products', label: 'Digital Products' },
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