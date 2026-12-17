// Order emails, sent once when an order is first marked paid (verify call or webhook).
//
// Mail goes out through a small Google Apps Script web app owned by the shop's
// Google Workspace account (see /email/order-emails.gs), so customers get it from
// the shop's own address and replies land in the shop's inbox.
//
// Supabase secrets:
//   ORDER_EMAIL_URL     the Apps Script web app URL (.../exec)
//   ORDER_EMAIL_SECRET  the same value as the script property ORDER_EMAIL_SECRET
//   SITE_URL            optional, defaults to https://kaizen3dlabs.com
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SHOP = {
  name: 'Kaizen 3D Labs',
  address: 'Hosur, Tamil Nadu, India',
  phone: '+91 73391 73312',
  email: 'orders@kaizen3dlabs.com',
}

type Item = { product_name: string; quantity: number; price_at_purchase: number }
type Order = Record<string, any> & { id: string; order_items: Item[] }

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

const inr = (n: unknown) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

const orderRef = (id: string) => id.slice(0, 8).toUpperCase()

const dateIN = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })

/** Item names for the customer: the LayerHello logo storage link becomes "custom logo". */
export const customerItemName = (name: string) => name.replace(/\s*·\s*Logo file:\s*[^\s)]+/g, ' · custom logo')

/** Item names for the shop: the logo link stays, as a clickable link. */
const shopItemName = (name: string) =>
  esc(name).replace(/(https?:\/\/[^\s)]+)/g, '<a href="$1">open logo file</a>')

function siteUrl() {
  return (Deno.env.get('SITE_URL') || 'https://kaizen3dlabs.com').replace(/\/+$/, '')
}

function addressLines(o: Order) {
  return [
    o.company_name,
    o.shipping_address,
    `${o.shipping_city}, ${o.shipping_state} ${o.shipping_zip}`,
    o.shipping_country,
  ].filter(Boolean)
}

function totalsRows(o: Order) {
  const rows: [string, string][] = [['Subtotal', inr(o.subtotal)]]
  if (Number(o.discount_amount) > 0) rows.push([`Discount${o.promo_code ? ` (${o.promo_code})` : ''}`, '− ' + inr(o.discount_amount)])
  rows.push(['Delivery', Number(o.shipping_cost) > 0 ? inr(o.shipping_cost) : 'Free'])
  return rows
}

function itemsTable(o: Order, nameOf: (n: string) => string) {
  const td = 'padding:8px 6px;border-bottom:1px solid #e5e7eb;font-size:13px;vertical-align:top'
  const rows = o.order_items.map((i) => `
    <tr>
      <td style="${td}">${nameOf(i.product_name)}</td>
      <td style="${td};text-align:center">${i.quantity}</td>
      <td style="${td};text-align:right">${inr(i.price_at_purchase)}</td>
      <td style="${td};text-align:right">${inr(Number(i.price_at_purchase) * i.quantity)}</td>
    </tr>`).join('')
  const th = 'padding:8px 6px;border-bottom:2px solid #111827;font-size:12px;text-align:left;color:#374151'
  const totals = totalsRows(o).map(([k, v]) => `
    <tr><td colspan="3" style="padding:4px 6px;text-align:right;font-size:13px;color:#374151">${esc(k)}</td>
        <td style="padding:4px 6px;text-align:right;font-size:13px">${esc(v)}</td></tr>`).join('')
  return `
  <table style="width:100%;border-collapse:collapse;margin:12px 0">
    <tr><th style="${th}">Item</th><th style="${th};text-align:center">Qty</th>
        <th style="${th};text-align:right">Price</th><th style="${th};text-align:right">Amount</th></tr>
    ${rows}
    ${totals}
    <tr><td colspan="3" style="padding:8px 6px;text-align:right;font-size:15px;font-weight:700;border-top:2px solid #111827">Total paid</td>
        <td style="padding:8px 6px;text-align:right;font-size:15px;font-weight:700;border-top:2px solid #111827">${inr(o.total)}</td></tr>
  </table>`
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
const below100 = (n: number) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''))
const below1000 = (n: number) =>
  [n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred` : '', below100(n % 100)].filter(Boolean).join(' ')
const wholeInWords = (n: number): string => {
  if (n === 0) return 'Zero'
  const parts: string[] = []
  if (n >= 1e7) parts.push(`${wholeInWords(Math.floor(n / 1e7))} Crore`)
  const lakh = Math.floor(n / 1e5) % 100
  const thousand = Math.floor(n / 1e3) % 100
  if (lakh) parts.push(`${below100(lakh)} Lakh`)
  if (thousand) parts.push(`${below100(thousand)} Thousand`)
  if (n % 1000) parts.push(below1000(n % 1000))
  return parts.join(' ')
}
/** Same as amountInWords in src/lib/orderText.js. */
export function amountInWords(amount: unknown) {
  const paiseTotal = Math.round(Math.abs(Number(amount || 0)) * 100)
  const paise = paiseTotal % 100
  return `Indian Rupees ${wholeInWords(Math.floor(paiseTotal / 100))}${paise ? ` and ${below100(paise)} Paise` : ''} Only`
}

const inr2 = (n: unknown) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const INVOICE_TERMS = [
  'Custom and personalised items cannot be cancelled or refunded once production starts.',
  'Items damaged in transit or defective can be reported within 7 days of delivery.',
  'Disputes are subject to the jurisdiction of courts in Krishnagiri District, Tamil Nadu.',
]

/**
 * Printable invoice, attached to the customer's email as a PDF. Same design as the
 * /invoice page (src/pages/Invoice.jsx), built from tables and PNGs with inline styles
 * because Apps Script's HTML-to-PDF converter ignores flexbox, grid and inline SVG.
 */
export function invoiceHtml(o: Order) {
  const ref = orderRef(o.id)
  const paidOn = dateIN(o.paid_at || o.created_at)
  const site = siteUrl()
  const INK = '#0b0b0f', BLUE = '#1f6feb', GREEN = '#166534'
  const label = `font-size:10px;font-weight:bold;letter-spacing:1.5px;color:${BLUE};text-transform:uppercase;padding-bottom:6px`
  const cell = 'padding:11px 10px;border-bottom:1px solid #e5e7eb;font-size:12px;vertical-align:top'
  const th = `background:${INK};color:#ffffff;font-size:10px;font-weight:bold;letter-spacing:1px;padding:9px 10px;text-align:left`

  const items = o.order_items.map((i, n) => `
      <tr>
        <td style="${cell}">${n + 1}</td>
        <td style="${cell};font-weight:bold;color:${INK}">${esc(customerItemName(i.product_name))}</td>
        <td style="${cell};text-align:center">${i.quantity}</td>
        <td style="${cell};text-align:right">${inr2(i.price_at_purchase)}</td>
        <td style="${cell};text-align:right">${inr2(Number(i.price_at_purchase) * i.quantity)}</td>
      </tr>`).join('')

  const row = (k: string, v: string, style = '') =>
    `<tr><td style="padding:7px 10px;font-size:12px;${style}">${esc(k)}</td><td style="padding:7px 10px;font-size:12px;text-align:right;${style}">${esc(v)}</td></tr>`
  const totals = [
    row('Subtotal', inr2(o.subtotal)),
    Number(o.discount_amount) > 0 ? row(`Discount${o.promo_code ? ` (${o.promo_code})` : ''}`, '− ' + inr2(o.discount_amount)) : '',
    row('Delivery', Number(o.shipping_cost) > 0 ? inr2(o.shipping_cost) : 'Free'),
    `<tr><td bgcolor="${INK}" style="background:${INK};color:#ffffff;font-size:15px;font-weight:bold;padding:11px 10px">Total</td>
         <td bgcolor="${INK}" style="background:${INK};color:#ffffff;font-size:15px;font-weight:bold;padding:11px 10px;text-align:right">${inr2(o.total)}</td></tr>`,
    row('Paid online', '− ' + inr2(o.total), `color:${GREEN};font-weight:bold`),
    row('Balance due', inr2(0), 'border-top:1px solid #e5e7eb;font-weight:bold'),
  ].join('')

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Invoice KZ-${ref}</title></head>
<body style="margin:0;font-family:Arial,Helvetica,sans-serif;color:#1f2937;font-size:12px">
  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>
    <td bgcolor="${INK}" style="background:${INK};padding:26px 32px 22px;vertical-align:middle">
      <img src="${site}/brand/invoice-logo.png" alt="${SHOP.name}" height="90" style="height:90px;display:block">
    </td>
    <td bgcolor="${INK}" style="background:${INK};padding:26px 32px 22px;vertical-align:middle;text-align:right;color:#ffffff">
      <div style="font-size:28px;letter-spacing:8px;color:#ffffff">INVOICE</div>
      <div style="margin-top:8px;font-size:11px;line-height:1.7;color:#cbd5e1">
        Invoice no. <b style="color:#ffffff">KZ-${ref}</b><br>Invoice date <b style="color:#ffffff">${paidOn}</b><br>Order <b style="color:#ffffff">#${ref}</b>
      </div>
    </td>
  </tr>
  <tr><td colspan="2" bgcolor="${BLUE}" style="background:${BLUE};height:3px;font-size:0;line-height:0">&nbsp;</td></tr></table>

  <div style="padding:26px 32px 0">
    <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:#dcfce7;color:${GREEN};font-weight:bold;font-size:11px;letter-spacing:1.5px;border:1px solid #86efac">PAID</span>

    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:22px;font-size:12px;line-height:1.65"><tr>
      <td style="vertical-align:top;width:31%;padding-right:16px">
        <div style="${label}">From</div>
        <div style="font-size:14px;font-weight:bold;color:${INK}">${SHOP.name}</div>
        ${SHOP.address}<br>${SHOP.phone}<br>${SHOP.email}
      </td>
      <td style="vertical-align:top;width:38%;padding-right:16px">
        <div style="${label}">Bill / Ship to</div>
        <div style="font-size:14px;font-weight:bold;color:${INK}">${esc(o.customer_name)}</div>
        ${addressLines(o).map(esc).join('<br>')}<br>${esc(o.customer_phone)}<br>${esc(o.customer_email)}
        ${o.gst_number ? `<br>GSTIN: ${esc(o.gst_number)}` : ''}
      </td>
      <td style="vertical-align:top;width:31%">
        <div style="${label}">Payment</div>
        Status: <b style="color:${GREEN}">Paid in full</b><br>Method: Online (Razorpay)<br>
        ${o.razorpay_payment_id ? `Payment ID: ${esc(o.razorpay_payment_id)}<br>` : ''}Paid on: ${paidOn}
      </td>
    </tr></table>

    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:26px">
      <tr>
        <th bgcolor="${INK}" style="${th};width:7%">#</th><th bgcolor="${INK}" style="${th}">DESCRIPTION</th>
        <th bgcolor="${INK}" style="${th};width:9%;text-align:center">QTY</th>
        <th bgcolor="${INK}" style="${th};width:16%;text-align:right">RATE</th>
        <th bgcolor="${INK}" style="${th};width:16%;text-align:right">AMOUNT</th>
      </tr>
      ${items}
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:20px"><tr>
      <td style="vertical-align:top;padding-right:24px">
        <div style="${label}">Amount in words</div>
        <div style="font-size:12px;font-weight:bold;color:${INK}">${amountInWords(o.total)}</div>
      </td>
      <td style="vertical-align:top;width:300px">
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${totals}</table>
      </td>
    </tr></table>

    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:34px;border-top:1px solid #e5e7eb"><tr>
      <td style="vertical-align:top;padding-top:20px;padding-right:24px">
        <div style="${label}">Terms &amp; notes</div>
        <ul style="margin:0;padding-left:16px;line-height:1.7;color:#4b5563;font-size:11px">
          ${INVOICE_TERMS.map((t) => `<li>${t}</li>`).join('')}
        </ul>
      </td>
      <td style="vertical-align:bottom;text-align:right;width:240px;padding-top:20px">
        <div style="font-weight:bold;color:${INK}">For ${SHOP.name}</div>
        <img src="${site}/brand/invoice-seal.png" alt="Kaizen 3D Labs seal" width="110" height="110" style="width:110px;height:110px;margin:6px 24px 0 0">
        <div style="border-top:1px solid #9ca3af;margin-top:2px;padding-top:5px;font-size:11px;color:#4b5563">Authorised Signatory</div>
      </td>
    </tr></table>

    <div style="margin-top:30px;text-align:center;font-size:13px;font-weight:bold;color:${INK}">Thank you for shopping with ${SHOP.name}!</div>
    <div style="text-align:center;font-size:10px;color:#9ca3af;margin-top:3px">This is a computer-generated invoice.</div>
  </div>

  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:30px"><tr>
    <td bgcolor="${INK}" style="background:${INK};padding:14px 32px;font-size:10px;color:${BLUE};font-weight:bold">${esc(site.replace(/^https?:\/\//, ''))}</td>
    <td bgcolor="${INK}" style="background:${INK};padding:14px 32px;font-size:10px;color:#cbd5e1;text-align:right">${SHOP.email} &nbsp;·&nbsp; ${SHOP.phone}</td>
  </tr></table>
</body></html>`
}

function customerEmail(o: Order) {
  const first = String(o.customer_name || '').trim().split(/\s+/)[0] || 'there'
  const invoice = `${siteUrl()}/invoice?id=${o.id}`
  const track = `${siteUrl()}/track-order?id=${o.id}`
  const btn = 'display:inline-block;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px'
  return `<div style="font-family:Arial,Helvetica,sans-serif;color:#111827;max-width:600px;margin:0 auto">
  <h2 style="margin:0 0 8px">Thank you for your order, ${esc(first)}!</h2>
  <p style="font-size:14px;color:#374151;margin:0 0 4px">We've received your payment and your order <b>#${orderRef(o.id)}</b> is confirmed.</p>
  <p style="font-size:14px;color:#374151;margin:0 0 16px">Your invoice is attached. We'll email you again when your order ships.</p>
  ${itemsTable(o, (n) => esc(customerItemName(n)))}
  <p style="font-size:13px;color:#374151;line-height:1.6"><b>Delivering to</b><br>${esc(o.customer_name)}<br>${addressLines(o).map(esc).join('<br>')}</p>
  <p style="margin:20px 0">
    <a href="${track}" style="${btn};background:#2563eb;color:#ffffff">Track your order</a>
    &nbsp;<a href="${invoice}" style="${btn};background:#f3f4f6;color:#111827">View invoice</a>
  </p>
  <p style="font-size:12px;color:#6b7280">Questions? Just reply to this email or call ${SHOP.phone}.<br>${SHOP.name}, ${SHOP.address}</p>
</div>`
}

function shopEmail(o: Order) {
  const admin = `${siteUrl()}/admin/orders`
  return `<div style="font-family:Arial,Helvetica,sans-serif;color:#111827;max-width:640px">
  <h2 style="margin:0 0 8px">New paid order #${orderRef(o.id)} · ${inr(o.total)}</h2>
  <p style="font-size:14px;margin:0 0 12px">${esc(o.customer_name)} · ${esc(o.customer_phone)}${o.alt_phone ? ` / ${esc(o.alt_phone)}` : ''} · <a href="mailto:${esc(o.customer_email)}">${esc(o.customer_email)}</a></p>
  ${itemsTable(o, shopItemName)}
  <p style="font-size:13px;line-height:1.6"><b>Ship to</b><br>${addressLines(o).map(esc).join('<br>')}${o.shipping_method === 'priority' ? '<br><b>Priority delivery</b>' : ''}${o.gst_number ? `<br>GSTIN: ${esc(o.gst_number)}` : ''}</p>
  <p style="font-size:13px">Razorpay payment ID: ${esc(o.razorpay_payment_id || '—')}</p>
  <p><a href="${admin}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#2563eb;color:#fff;text-decoration:none;font-weight:700">Open in admin</a></p>
</div>`
}

/** Builds and sends the customer confirmation (with PDF invoice) and the shop alert. Never throws. */
export async function sendOrderEmails(supabase: SupabaseClient, orderId: string) {
  const url = Deno.env.get('ORDER_EMAIL_URL')
  const secret = Deno.env.get('ORDER_EMAIL_SECRET')
  if (!url || !secret) {
    console.warn('Order emails skipped: ORDER_EMAIL_URL / ORDER_EMAIL_SECRET not set')
    return
  }
  try {
    const { data: o, error } = await supabase
      .from('orders')
      .select('*, order_items (product_name, quantity, price_at_purchase)')
      .eq('id', orderId)
      .single()
    if (error || !o) throw error ?? new Error('order not found')
    const order = o as Order
    const ref = orderRef(order.id)

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret,
        messages: [
          {
            to: order.customer_email,
            subject: `Order confirmed #${ref} · ${SHOP.name}`,
            html: customerEmail(order),
            pdf: { name: `Kaizen3DLabs-Invoice-KZ-${ref}.pdf`, html: invoiceHtml(order) },
          },
          {
            to: 'shop',
            subject: `New order #${ref} · ${inr(order.total)} · ${order.customer_name}`,
            html: shopEmail(order),
            replyTo: order.customer_email,
          },
        ],
      }),
    })
    const out = await res.json().catch(() => null)
    if (!res.ok || !out?.ok) throw new Error(`email service replied ${res.status} ${JSON.stringify(out)}`)
    console.log(`Order emails sent for ${ref}: ${out.sent}`)
  } catch (err) {
    console.error(`Order emails failed for ${orderId}`, err)
  }
}

/** Sends in the background so the customer's payment confirmation isn't held up. */
export function sendOrderEmailsInBackground(supabase: SupabaseClient, orderId: string) {
  const job = sendOrderEmails(supabase, orderId)
  // deno-lint-ignore no-explicit-any
  const runtime = (globalThis as any).EdgeRuntime
  if (runtime?.waitUntil) runtime.waitUntil(job)
  return job
}
