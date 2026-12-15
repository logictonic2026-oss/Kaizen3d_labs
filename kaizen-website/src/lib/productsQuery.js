// The active-products request, shared by the app (lib/catalog.js) and the build
// (vite.config.js preloads it from the home page HTML). The two URLs must match exactly
// for the browser to reuse the preloaded response, so both build it here.
// The key goes in the URL rather than in headers: a plain GET needs no CORS preflight.
const PRODUCT_COLUMNS = 'id,slug,name,subtitle,price,original_price,discount_label,images,tag,category,created_at'

export const activeProductsUrl = (supabaseUrl, anonKey) =>
  `${supabaseUrl}/rest/v1/products?select=${PRODUCT_COLUMNS}&is_active=eq.true&order=created_at.desc&apikey=${anonKey}`
