import { supabase } from '../supabase'
import { LAYERHELLO_SLUG } from '../../supabase/functions/_shared/layerhello.js'

// Active products, newest first. Loaded once per visit and shared by the
// home page sections (new launches and shop by category).
let request = null

export function loadActiveProducts() {
  if (!request) {
    request = supabase
      .from('products')
      .select('id, slug, name, subtitle, price, original_price, discount_label, images, tag, category, created_at')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) { request = null; return [] }
        return data ?? []
      })
  }
  return request
}

export const firstImage = (product) => (Array.isArray(product?.images) ? product.images[0] : null) || null

// LayerHello has its own page; other products are bought from their collection page.
export const productLink = (product) =>
  product.slug === LAYERHELLO_SLUG ? `/products/${LAYERHELLO_SLUG}` : `/collections/${product.category || 'all'}`
