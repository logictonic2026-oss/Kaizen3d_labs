// Order helpers shared by the confirmation, tracking and invoice pages.

/** Order reference shown to customers: first 8 characters of the order ID. */
export const orderRef = (id) => String(id || '').slice(0, 8).toUpperCase()

/** Item names for customers: the LayerHello logo storage link becomes "custom logo". */
export const customerItemName = (name) =>
  String(name || '').replace(/\s*·\s*Logo file:\s*[^\s)]+/g, ' · custom logo')

export const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(n || 0))

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

const below100 = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''))

const below1000 = (n) =>
  [n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred` : '', below100(n % 100)].filter(Boolean).join(' ')

/** Whole number in Indian-system words (crore, lakh, thousand). */
const wholeInWords = (n) => {
  if (n === 0) return 'Zero'
  const parts = []
  if (n >= 1e7) parts.push(`${wholeInWords(Math.floor(n / 1e7))} Crore`)
  const lakh = Math.floor(n / 1e5) % 100
  const thousand = Math.floor(n / 1e3) % 100
  if (lakh) parts.push(`${below100(lakh)} Lakh`)
  if (thousand) parts.push(`${below100(thousand)} Thousand`)
  if (n % 1000) parts.push(below1000(n % 1000))
  return parts.join(' ')
}

/** Invoice amount in words, e.g. 375 → "Indian Rupees Three Hundred Seventy-Five Only". */
export const amountInWords = (amount) => {
  const paiseTotal = Math.round(Math.abs(Number(amount || 0)) * 100)
  const rupees = Math.floor(paiseTotal / 100)
  const paise = paiseTotal % 100
  return `Indian Rupees ${wholeInWords(rupees)}${paise ? ` and ${below100(paise)} Paise` : ''} Only`
}
