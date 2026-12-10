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

/** Printable invoice, attached to the customer's email as a PDF. */
export function invoiceHtml(o: Order) {
  const paid = o.paid_at || o.created_at
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Invoice ${orderRef(o.id)}</title></head>
<body style="font-family:Arial,Helvetica,sans-serif;color:#111827;margin:32px">
  <table style="width:100%;border-collapse:collapse"><tr>
    <td style="vertical-align:top">
      <div style="font-size:22px;font-weight:700">${SHOP.name}</div>
      <div style="font-size:12px;color:#4b5563;line-height:1.6">${SHOP.address}<br>${SHOP.phone}<br>${esc(siteUrl().replace(/^https?:\/\//, ''))}</div>
    </td>
    <td style="vertical-align:top;text-align:right">
      <div style="font-size:20px;font-weight:700;letter-spacing:1px">INVOICE</div>
      <div style="font-size:12px;color:#4b5563;line-height:1.6">
        Invoice no. KZ-${orderRef(o.id)}<br>Date: ${dateIN(paid)}<br>Order #${orderRef(o.id)}
      </div>
    </td>
  </tr></table>
  <table style="width:100%;border-collapse:collapse;margin-top:24px"><tr>
    <td style="vertical-align:top;font-size:12px;line-height:1.6;width:50%">
      <div style="font-weight:700;color:#374151;margin-bottom:4px">BILL / SHIP TO</div>
      ${esc(o.customer_name)}<br>${addressLines(o).map(esc).join('<br>')}<br>${esc(o.customer_phone)}<br>${esc(o.customer_email)}
      ${o.gst_number ? `<br>GSTIN: ${esc(o.gst_number)}` : ''}
    </td>
    <td style="vertical-align:top;font-size:12px;line-height:1.6;text-align:right">
      <div style="font-weight:700;color:#374151;margin-bottom:4px">PAYMENT</div>
      Paid online via Razorpay<br>${o.razorpay_payment_id ? `Payment ID: ${esc(o.razorpay_payment_id)}<br>` : ''}Paid on ${dateIN(paid)}
    </td>
  </tr></table>
  ${itemsTable(o, (n) => esc(customerItemName(n)))}
  <p style="font-size:11px;color:#6b7280;margin-top:24px">Thank you for shopping with ${SHOP.name}. Questions about this order? Reply to the order email or call ${SHOP.phone}.</p>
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
