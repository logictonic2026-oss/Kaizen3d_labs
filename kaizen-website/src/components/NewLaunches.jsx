import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { firstImage, loadActiveProducts, productLink } from '../lib/catalog'

const MAX_LAUNCHES = 3
const SLIDE_MS = 5000

const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)

// Hero panel: the newest products that have a photo, one at a time.
export default function NewLaunches() {
  const [launches, setLaunches] = useState(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    let live = true
    loadActiveProducts().then(products => {
      if (live) setLaunches(products.filter(firstImage).slice(0, MAX_LAUNCHES))
    })
    return () => { live = false }
  }, [])

  const count = launches?.length ?? 0
  useEffect(() => {
    if (count < 2 || paused) return
    const timer = setInterval(() => setIndex(i => (i + 1) % count), SLIDE_MS)
    return () => clearInterval(timer)
  }, [count, paused])

  const frame = {
    position: 'relative', width: '100%', aspectRatio: '4/5', borderRadius: 16, overflow: 'hidden',
    background: '#16181d', border: '1px solid rgba(255,255,255,0.08)',
  }

  if (!launches) return <div style={frame} aria-busy="true" aria-label="Loading new launches" />
  if (!count) return null

  const product = launches[index % count]
  const original = Number(product.original_price)
  const showOriginal = original > Number(product.price)

  return (
    <section aria-label="New launches" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div style={frame}>
        <AnimatePresence initial={false} mode="popLayout">
          {/* Fade only: a slide that starts scaled up counts as a new "largest paint" each time it
              changes, which makes the page look seconds slower to Google's speed measurement. */}
          <motion.div key={product.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} style={{ position: 'absolute', inset: 0 }}>
            <Link to={productLink(product)} aria-label={`${product.name}: shop now`} style={{ position: 'absolute', inset: 0, color: 'inherit', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
              <img src={firstImage(product)} alt={product.name} fetchPriority={index === 0 ? 'high' : 'auto'} style={{ width: '100%', flex: 1, minHeight: 0, objectFit: 'cover' }} />
              <span style={{
                position: 'absolute', top: 16, left: 16, background: 'var(--cobalt-blue)', color: '#fff', fontSize: '0.75rem',
                fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', padding: '0.35rem 0.8rem', borderRadius: 30,
              }}>
                New launch
              </span>
              <div style={{ padding: '1.1rem 1.4rem 1.3rem', color: '#fff', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                {product.subtitle && (
                  <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.75)', marginBottom: '0.25rem' }}>{product.subtitle}</div>
                )}
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 800, lineHeight: 1.15 }}>{product.name}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.5rem', margin: '0.5rem 0 0.9rem' }}>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>{formatINR(product.price)}</span>
                  {product.discount_label && (
                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#22c55e' }}>[ {product.discount_label} ]</span>
                  )}
                  {showOriginal && (
                    <span style={{ fontSize: '0.95rem', color: 'rgba(255,255,255,0.6)', textDecoration: 'line-through' }}>{formatINR(original)}</span>
                  )}
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem', fontWeight: 700, borderBottom: '1px solid var(--kaizen-blue)', paddingBottom: 2 }}>
                  Shop now →
                </span>
              </div>
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>

      {count > 1 && (
        <div role="tablist" aria-label="Choose a new launch" style={{ display: 'flex', gap: '0.6rem', marginTop: '0.9rem' }}>
          {launches.map((item, i) => {
            const active = i === index % count
            return (
              <button key={item.id} type="button" role="tab" aria-selected={active} aria-label={item.name} onClick={() => setIndex(i)}
                style={{
                  flex: 1, display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.4rem', borderRadius: 12, textAlign: 'left',
                  border: `1px solid ${active ? 'var(--cobalt-blue)' : 'rgba(255,255,255,0.08)'}`,
                  background: active ? 'rgba(58,111,247,0.12)' : 'rgba(255,255,255,0.03)', color: 'var(--warm-white)', minWidth: 0,
                }}>
                <img src={firstImage(item)} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
