import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { amountInWords, customerItemName, formatINR, orderRef } from '../lib/orderText'

// Same design and details as the emailed PDF invoice (supabase/functions/_shared/orderEmails.ts).
const SHOP = {
  name: 'Kaizen 3D Labs',
  address: 'Hosur, Tamil Nadu, India',
  phone: '+91 73391 73312',
  email: 'orders@kaizen3dlabs.com',
  site: 'kaizen3dlabs.com',
}

const INVOICE_TERMS = [
  'Custom and personalised items cannot be cancelled or refunded once production starts.',
  'Items damaged in transit or defective can be reported within 7 days of delivery.',
  'Disputes are subject to the jurisdiction of courts in Krishnagiri District, Tamil Nadu.',
]

const dateIN = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })

const INK = '#0b0b0f'
const BLUE = '#1f6feb'

const PRINT_CSS = `
  .inv-page { min-height: 100vh; background: #e5e7eb; padding: 2rem 1rem; color: #1f2937; font-family: "Segoe UI", Arial, Helvetica, sans-serif; }
  .inv-bar { max-width: 210mm; margin: 0 auto 1rem; display: flex; gap: 0.75rem; justify-content: space-between; align-items: center; flex-wrap: wrap; }
  .inv-bar button, .inv-bar a { font: 600 0.9rem "Segoe UI", Arial, sans-serif; padding: 0.6rem 1.1rem; border-radius: 8px; cursor: pointer; text-decoration: none; }
  .inv-paper { box-sizing: border-box; max-width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff; box-shadow: 0 4px 24px rgba(0,0,0,0.12); position: relative; padding-bottom: 22mm; font-size: 12px; line-height: 1.3; }
  .inv-msg { padding: 3rem 2.5rem; font-size: 0.95rem; }
  .inv-paper * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

  .inv-band { background: ${INK}; color: #fff; padding: 11mm 14mm 9mm; display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
  .inv-band img { height: 26mm; display: block; }
  .inv-band .t { text-align: right; }
  .inv-band h1 { margin: 0; font-size: 30px; font-weight: 300; letter-spacing: 0.32em; color: #fff; }
  .inv-band .meta { margin-top: 8px; font-size: 11.5px; line-height: 1.7; color: #cbd5e1; }
  .inv-band .meta b { color: #fff; font-weight: 600; }
  .inv-accent { height: 3px; background: ${BLUE}; }

  .inv-body { padding: 9mm 14mm 0; }
  .inv-status { display: inline-block; padding: 4px 12px; border-radius: 999px; background: #dcfce7; color: #166534; font-weight: 700; font-size: 11px; letter-spacing: 0.12em; border: 1px solid #86efac; }
  .inv-parties { display: grid; grid-template-columns: 1fr 1.2fr 1fr; gap: 8mm; margin-top: 7mm; line-height: 1.65; }
  .inv-label { font-size: 10px; font-weight: 700; letter-spacing: 0.14em; color: ${BLUE}; margin-bottom: 6px; text-transform: uppercase; }
  .inv-name { font-size: 14px; font-weight: 700; color: ${INK}; }

  .inv-items { width: 100%; border-collapse: collapse; margin-top: 7mm; }
  .inv-items th { background: ${INK}; color: #fff; font-size: 10.5px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; padding: 9px 10px; text-align: left; }
  .inv-items td { padding: 12px 10px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  .inv-items .desc { color: ${INK}; font-weight: 600; font-size: 12.5px; }
  .inv-paper .c { text-align: center; } .inv-paper .r { text-align: right; white-space: nowrap; }

  .inv-summary { display: flex; justify-content: space-between; gap: 10mm; margin-top: 7mm; flex-wrap: wrap; }
  .inv-words { flex: 1; min-width: 55mm; padding-top: 4px; }
  .inv-words .v { font-size: 12.5px; font-weight: 600; color: ${INK}; }
  .inv-totals { width: 78mm; border-collapse: collapse; }
  .inv-totals td { padding: 7px 10px; }
  .inv-totals .grand td { background: ${INK}; color: #fff; font-size: 15px; font-weight: 700; padding: 11px 10px; }
  .inv-totals .paid td { color: #166534; font-weight: 600; }
  .inv-totals .due td { border-top: 1px solid #e5e7eb; font-weight: 700; }

  .inv-notes { display: grid; grid-template-columns: 1.4fr 1fr; gap: 10mm; margin-top: 8mm; padding-top: 6mm; border-top: 1px solid #e5e7eb; }
  .inv-notes ul { list-style: disc; margin: 0; padding-left: 16px; line-height: 1.7; color: #4b5563; font-size: 11px; }
  .inv-sign { text-align: right; align-self: end; position: relative; }
  .inv-sign .for { font-weight: 600; color: ${INK}; }
  .inv-sign .seal { position: absolute; right: 13mm; bottom: 4mm; width: 28mm; height: 28mm; }
  .inv-sign .line { margin: 30mm 0 5px auto; width: 55mm; border-top: 1px solid #9ca3af; }
  .inv-sign .who { font-size: 11px; color: #4b5563; }

  .inv-thanks { margin-top: 6mm; text-align: center; font-size: 13px; color: ${INK}; font-weight: 600; }
  .inv-gen { text-align: center; font-size: 10px; color: #9ca3af; margin-top: 3px; }
  .inv-foot { position: absolute; left: 0; right: 0; bottom: 0; background: ${INK}; color: #cbd5e1; font-size: 10.5px; padding: 5mm 14mm; display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
  .inv-foot b { color: ${BLUE}; font-weight: 600; }

  @media (max-width: 640px) {
    .inv-page { padding: 1rem 0.5rem; }
    .inv-paper { min-height: 0; padding-bottom: 0; }
    .inv-foot { position: static; margin-top: 6mm; padding: 5mm 6mm; }
    .inv-band, .inv-body { padding-left: 6mm; padding-right: 6mm; }
    .inv-band .t { text-align: left; }
    .inv-parties, .inv-notes { grid-template-columns: 1fr; gap: 5mm; }
    .inv-totals { width: 100%; }
    .inv-items th, .inv-items td { padding-left: 6px; padding-right: 6px; }
  }
  @media print {
    @page { size: A4; margin: 0; }
    html, body { margin: 0; padding: 0; background: #fff; }
    .inv-page { background: #fff; padding: 0; min-height: 0; }
    .inv-paper { box-shadow: none; max-width: none; width: 210mm; min-height: 296mm; }
    .inv-bar { display: none; }
  }
`

export default function Invoice() {
  const [params] = useSearchParams()
  const orderId = params.get('id')
  const [order, setOrder] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | missing

  useEffect(() => {
    if (!orderId) { setState('missing'); return }
    // Local preview only (npm run dev): /invoice?id=sample. Vite drops this from the live build.
    if (import.meta.env.DEV && orderId === 'sample') {
      setOrder({
        id: 'a1b2c3d4-0000-0000-0000-000000000000', payment_status: 'paid', paid_at: new Date().toISOString(),
        customer_name: 'Sample Customer', customer_phone: '+91 90000 00000', customer_email: 'customer@example.com',
        shipping_address: '12 Sample Street', shipping_city: 'Hosur', shipping_state: 'Tamil Nadu', shipping_zip: '635109',
        shipping_country: 'India', razorpay_payment_id: 'pay_SAMPLE123', subtotal: 1578, discount_amount: 100,
        promo_code: 'LAUNCH', shipping_cost: 0, total: 1478,
        order_items: [
          { id: 1, product_name: 'LayerHello NFC card · Black', quantity: 1, price_at_purchase: 1089 },
          { id: 2, product_name: 'LayerHello NFC card · White', quantity: 1, price_at_purchase: 489 },
        ],
      })
      setState('ready')
      return
    }
    supabase.rpc('get_order', { p_order_id: orderId }).then(({ data, error }) => {
      if (error || !data) { setState('missing'); return }
      setOrder(data)
      setState('ready')
    })
  }, [orderId])

  useEffect(() => {
    if (order) document.title = `Invoice KZ-${orderRef(order.id)} · ${SHOP.name}`
  }, [order])

  const paid = order?.payment_status === 'paid'

  return (
    <div className="inv-page">
      <style>{PRINT_CSS}</style>

      <div className="inv-bar">
        <Link to="/shop" style={{ background: '#fff', color: '#111827', border: '1px solid #d1d5db' }}>← Back to shop</Link>
        {state === 'ready' && paid && (
          <button type="button" onClick={() => window.print()} style={{ background: '#2563eb', color: '#fff', border: 'none' }}>
            Download PDF / Print
          </button>
        )}
      </div>

      <div className="inv-paper" style={state === 'ready' && paid ? undefined : { minHeight: 0, paddingBottom: 0 }}>
        {state === 'loading' && <p className="inv-msg">Loading invoice…</p>}

        {state === 'missing' && (
          <p className="inv-msg">We couldn't find this order. Please use the link from your order email, or <Link to="/contact">contact us</Link>.</p>
        )}

        {state === 'ready' && !paid && (
          <p className="inv-msg">The invoice for order #{orderRef(order.id)} will be ready once the payment is confirmed. Please check again in a minute.</p>
        )}

        {state === 'ready' && paid && <InvoiceBody order={order} />}
      </div>
    </div>
  )
}

function InvoiceBody({ order }) {
  const ref = orderRef(order.id)
  const paidOn = dateIN(order.paid_at || order.created_at)
  const address = [
    order.company_name,
    order.shipping_address,
    `${order.shipping_city}, ${order.shipping_state} ${order.shipping_zip}`,
    order.shipping_country,
  ].filter(Boolean)

  return (
    <>
      <div className="inv-band">
        <img src="/brand/invoice-logo.png" alt={SHOP.name} />
        <div className="t">
          <h1>INVOICE</h1>
          <div className="meta">
            Invoice no. <b>KZ-{ref}</b><br />
            Invoice date <b>{paidOn}</b><br />
            Order <b>#{ref}</b>
          </div>
        </div>
      </div>
      <div className="inv-accent" />

      <div className="inv-body">
        <span className="inv-status">PAID</span>

        <div className="inv-parties">
          <div>
            <div className="inv-label">From</div>
            <div className="inv-name">{SHOP.name}</div>
            {SHOP.address}<br />{SHOP.phone}<br />{SHOP.email}
          </div>
          <div>
            <div className="inv-label">Bill / Ship to</div>
            <div className="inv-name">{order.customer_name}</div>
            {address.map((line) => <React.Fragment key={line}>{line}<br /></React.Fragment>)}
            {order.customer_phone}<br />{order.customer_email}
            {order.gst_number && <><br />GSTIN: {order.gst_number}</>}
          </div>
          <div>
            <div className="inv-label">Payment</div>
            Status: <b style={{ color: '#166534' }}>Paid in full</b><br />
            Method: Online (Razorpay)<br />
            {order.razorpay_payment_id && <>Payment ID: {order.razorpay_payment_id}<br /></>}
            Paid on: {paidOn}
          </div>
        </div>

        <table className="inv-items">
          <thead>
            <tr>
              <th style={{ width: '7%' }}>#</th><th>Description</th><th className="c" style={{ width: '9%' }}>Qty</th>
              <th className="r" style={{ width: '16%' }}>Rate</th><th className="r" style={{ width: '16%' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.order_items.map((item, i) => (
              <tr key={item.id}>
                <td>{i + 1}</td>
                <td className="desc">{customerItemName(item.product_name)}</td>
                <td className="c">{item.quantity}</td>
                <td className="r">{formatINR(item.price_at_purchase)}</td>
                <td className="r">{formatINR(Number(item.price_at_purchase) * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="inv-summary">
          <div className="inv-words">
            <div className="inv-label">Amount in words</div>
            <div className="v">{amountInWords(order.total)}</div>
          </div>
          <table className="inv-totals">
            <tbody>
              <tr><td>Subtotal</td><td className="r">{formatINR(order.subtotal)}</td></tr>
              {Number(order.discount_amount) > 0 && (
                <tr>
                  <td>Discount{order.promo_code ? ` (${order.promo_code})` : ''}</td>
                  <td className="r">− {formatINR(order.discount_amount)}</td>
                </tr>
              )}
              <tr>
                <td>Delivery</td>
                <td className="r">{Number(order.shipping_cost) > 0 ? formatINR(order.shipping_cost) : 'Free'}</td>
              </tr>
              <tr className="grand"><td>Total</td><td className="r">{formatINR(order.total)}</td></tr>
              <tr className="paid"><td>Paid online</td><td className="r">− {formatINR(order.total)}</td></tr>
              <tr className="due"><td>Balance due</td><td className="r">{formatINR(0)}</td></tr>
            </tbody>
          </table>
        </div>

        <div className="inv-notes">
          <div>
            <div className="inv-label">Terms &amp; notes</div>
            <ul>{INVOICE_TERMS.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
          <div className="inv-sign">
            <div className="for">For {SHOP.name}</div>
            <img className="seal" src="/brand/invoice-seal.svg" alt="Kaizen 3D Labs seal" />
            <div className="line" />
            <div className="who">Authorised Signatory</div>
          </div>
        </div>

        <div className="inv-thanks">Thank you for shopping with {SHOP.name}!</div>
        <div className="inv-gen">This is a computer-generated invoice.</div>
      </div>

      <div className="inv-foot">
        <span><b>{SHOP.site}</b></span>
        <span>{SHOP.email} &nbsp;·&nbsp; {SHOP.phone}</span>
      </div>
    </>
  )
}
