import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { customerItemName, formatINR, orderRef } from '../lib/orderText'

// Same details as the emailed PDF invoice (supabase/functions/_shared/orderEmails.ts).
const SHOP = {
  name: 'Kaizen 3D Labs',
  address: 'Hosur, Tamil Nadu, India',
  phone: '+91 79040 01514',
  site: 'kaizen3dlabs.com',
}

const dateIN = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const PRINT_CSS = `
  .invoice-page { min-height: 100vh; background: #f3f4f6; padding: 2rem 1rem; color: #111827; font-family: Arial, Helvetica, sans-serif; }
  .invoice-paper { max-width: 800px; margin: 0 auto; background: #fff; padding: 2.5rem; border-radius: 8px; box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
  .invoice-bar { max-width: 800px; margin: 0 auto 1rem; display: flex; gap: 0.75rem; justify-content: space-between; align-items: center; flex-wrap: wrap; }
  .invoice-bar button, .invoice-bar a { font: 600 0.9rem Arial, sans-serif; padding: 0.6rem 1.1rem; border-radius: 8px; cursor: pointer; text-decoration: none; }
  .invoice-head, .invoice-parties { display: flex; justify-content: space-between; gap: 1.5rem; flex-wrap: wrap; }
  .invoice-parties { margin-top: 2rem; font-size: 0.8rem; line-height: 1.6; }
  .invoice-label { font-weight: 700; color: #374151; margin-bottom: 0.25rem; font-size: 0.75rem; letter-spacing: 0.04em; }
  .invoice-table { width: 100%; border-collapse: collapse; margin-top: 1.5rem; font-size: 0.85rem; }
  .invoice-table th { text-align: left; border-bottom: 2px solid #111827; padding: 0.5rem 0.4rem; font-size: 0.75rem; color: #374151; }
  .invoice-table td { border-bottom: 1px solid #e5e7eb; padding: 0.55rem 0.4rem; vertical-align: top; }
  .invoice-table .num { text-align: right; white-space: nowrap; }
  .invoice-table .qty { text-align: center; }
  .invoice-table tfoot td { border-bottom: none; padding: 0.3rem 0.4rem; }
  .invoice-table tfoot .grand td { border-top: 2px solid #111827; font-weight: 700; font-size: 1rem; padding-top: 0.6rem; }
  @media (max-width: 560px) { .invoice-paper { padding: 1.25rem; } }
  @media print {
    @page { margin: 14mm; }
    .invoice-page { background: #fff; padding: 0; }
    .invoice-paper { box-shadow: none; padding: 0; border-radius: 0; max-width: none; }
    .invoice-bar { display: none; }
  }
`

export default function Invoice() {
  const [params] = useSearchParams()
  const orderId = params.get('id')
  const [order, setOrder] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | missing

  useEffect(() => {
    if (!orderId) { setState('missing'); return }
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
    <div className="invoice-page">
      <style>{PRINT_CSS}</style>

      <div className="invoice-bar">
        <Link to="/shop" style={{ background: '#fff', color: '#111827', border: '1px solid #d1d5db' }}>← Back to shop</Link>
        {state === 'ready' && paid && (
          <button type="button" onClick={() => window.print()} style={{ background: '#2563eb', color: '#fff', border: 'none' }}>
            Download PDF / Print
          </button>
        )}
      </div>

      <div className="invoice-paper">
        {state === 'loading' && <p>Loading invoice…</p>}

        {state === 'missing' && (
          <p>We couldn't find this order. Please use the link from your order email, or <Link to="/contact">contact us</Link>.</p>
        )}

        {state === 'ready' && !paid && (
          <p>The invoice for order #{orderRef(order.id)} will be ready once the payment is confirmed. Please check again in a minute.</p>
        )}

        {state === 'ready' && paid && <InvoiceBody order={order} />}
      </div>
    </div>
  )
}

function InvoiceBody({ order }) {
  const paidOn = dateIN(order.paid_at || order.created_at)
  const address = [
    order.company_name,
    order.shipping_address,
    `${order.shipping_city}, ${order.shipping_state} ${order.shipping_zip}`,
    order.shipping_country,
  ].filter(Boolean)

  return (
    <>
      <div className="invoice-head">
        <div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{SHOP.name}</div>
          <div style={{ fontSize: '0.8rem', color: '#4b5563', lineHeight: 1.6 }}>
            {SHOP.address}<br />{SHOP.phone}<br />{SHOP.site}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '0.06em' }}>INVOICE</div>
          <div style={{ fontSize: '0.8rem', color: '#4b5563', lineHeight: 1.6 }}>
            Invoice no. KZ-{orderRef(order.id)}<br />Date: {paidOn}<br />Order #{orderRef(order.id)}
          </div>
        </div>
      </div>

      <div className="invoice-parties">
        <div>
          <div className="invoice-label">BILL / SHIP TO</div>
          {order.customer_name}<br />
          {address.map((line) => <React.Fragment key={line}>{line}<br /></React.Fragment>)}
          {order.customer_phone}<br />{order.customer_email}
          {order.gst_number && <><br />GSTIN: {order.gst_number}</>}
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="invoice-label">PAYMENT</div>
          Paid online via Razorpay<br />
          {order.razorpay_payment_id && <>Payment ID: {order.razorpay_payment_id}<br /></>}
          Paid on {paidOn}
        </div>
      </div>

      <table className="invoice-table">
        <thead>
          <tr><th>Item</th><th className="qty">Qty</th><th className="num">Price</th><th className="num">Amount</th></tr>
        </thead>
        <tbody>
          {order.order_items.map((item) => (
            <tr key={item.id}>
              <td>{customerItemName(item.product_name)}</td>
              <td className="qty">{item.quantity}</td>
              <td className="num">{formatINR(item.price_at_purchase)}</td>
              <td className="num">{formatINR(Number(item.price_at_purchase) * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><td colSpan={3} className="num">Subtotal</td><td className="num">{formatINR(order.subtotal)}</td></tr>
          {Number(order.discount_amount) > 0 && (
            <tr>
              <td colSpan={3} className="num">Discount{order.promo_code ? ` (${order.promo_code})` : ''}</td>
              <td className="num">− {formatINR(order.discount_amount)}</td>
            </tr>
          )}
          <tr>
            <td colSpan={3} className="num">Delivery</td>
            <td className="num">{Number(order.shipping_cost) > 0 ? formatINR(order.shipping_cost) : 'Free'}</td>
          </tr>
          <tr className="grand"><td colSpan={3} className="num">Total paid</td><td className="num">{formatINR(order.total)}</td></tr>
        </tfoot>
      </table>

      <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '2rem' }}>
        Thank you for shopping with {SHOP.name}. Questions about this order? Reply to your order email or call {SHOP.phone}.
      </p>
    </>
  )
}
