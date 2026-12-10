// Order helpers shared by the confirmation, tracking and invoice pages.

/** Order reference shown to customers: first 8 characters of the order ID. */
export const orderRef = (id) => String(id || '').slice(0, 8).toUpperCase()

/** Item names for customers: the LayerHello logo storage link becomes "custom logo". */
export const customerItemName = (name) =>
  String(name || '').replace(/\s*·\s*Logo file:\s*[^\s)]+/g, ' · custom logo')

export const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(n || 0))
