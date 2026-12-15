import { LAYERHELLO_SLUG } from '../../supabase/functions/_shared/layerhello.js'
import { activeProductsUrl } from './productsQuery.js'

// Active products, newest first. Loaded once per visit and shared by the
// home page sections (new launches and shop by category).
// A plain REST request instead of the Supabase client, so the home page does not download
// the whole Supabase library first. Same anon key, so the same row-level security applies.
// The home page HTML preloads this exact URL, so it is usually already on its way.
let request = null

export function loadActiveProducts() {
  if (!request) {
    request = fetch(activeProductsUrl(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY))
      .then(res => (res.ok ? res.json() : Promise.reject(new Error(`products ${res.status}`))))
      .then(data => (Array.isArray(data) ? data : []))
      .catch(() => { request = null; return [] })
  }
  return request
}

export const firstImage = (product) => (Array.isArray(product?.images) ? product.images[0] : null) || null

// LayerHello has its own page; other products are bought from their collection page.
export const productLink = (product) =>
  product.slug === LAYERHELLO_SLUG ? `/products/${LAYERHELLO_SLUG}` : `/collections/${product.category || 'all'}`
