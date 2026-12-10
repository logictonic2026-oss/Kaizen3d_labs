import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Reveal, StaggerReveal, StaggerItem } from './animations'
import { catalogCategories } from '../categories'
import { firstImage, loadActiveProducts } from '../lib/catalog'

// Shown when a category has no product photo yet.
const FALLBACK = {
  'digital-products':   { image: '/layerhello/layerhello-in-use.jpg', blurb: 'Personalised cards you tap to share' },
  'car-dashboard-idol': { image: '/product-ganesha-1.jpg',       blurb: 'A companion for every journey' },
  'divine-idols':       { image: '/product-venkateshwara-1.jpg', blurb: 'For your home temple' },
  'gifting-elements':   { image: '/product-kumkum-1.jpg',        blurb: 'Gifts for every occasion' },
  'custom-products':    { image: '/organizer.png',               blurb: 'Useful prints for desk and home' },
}

const countLabel = (n) => (n === 0 ? 'Coming soon' : n === 1 ? '1 product' : `${n} products`)

// Categories with products come first, the most recently stocked leading; empty ones last.
function arrangeCategories(products) {
  const byCategory = new Map()
  for (const p of products) {
    const list = byCategory.get(p.category) ?? []
    list.push(p)
    byCategory.set(p.category, list)
  }
  return catalogCategories(products.map(p => p.category))
    .map(({ slug, label }, order) => {
      const items = byCategory.get(slug) ?? []
      return {
        slug, label, order,
        count: items.length,
        newest: items[0]?.created_at ?? '',
        image: items.map(firstImage).find(Boolean) ?? FALLBACK[slug]?.image ?? null,
        blurb: FALLBACK[slug]?.blurb ?? '',
      }
    })
    .sort((a, b) => (b.count > 0) - (a.count > 0) || b.newest.localeCompare(a.newest) || a.order - b.order)
}

export default function HomeCategories() {
  const [products, setProducts] = useState([])

  useEffect(() => {
    let live = true
    loadActiveProducts().then(list => { if (live) setProducts(list) })
    return () => { live = false }
  }, [])

  const categories = useMemo(() => arrangeCategories(products), [products])

  return (
    <section style={{ padding: '5rem 1.5rem', position: 'relative' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <Reveal>
              <span className="tag">Shop by category</span>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.75rem)', fontWeight: 800, margin: '0.5rem 0 0', letterSpacing: '-0.02em' }}>
                What are you looking for?
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.12}>
            <Link to="/shop" style={{ color: 'var(--warm-white)', fontWeight: 600, fontSize: '0.95rem', textDecoration: 'none', borderBottom: '1px solid var(--kaizen-blue)', paddingBottom: 2 }}>
              View all products →
            </Link>
          </Reveal>
        </div>

        <StaggerReveal className="home-categories__grid">
          {categories.map(cat => (
            <StaggerItem key={cat.slug}>
              <Link to={`/collections/${cat.slug}`} aria-label={`${cat.label}: ${countLabel(cat.count)}`}
                style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}>
                <motion.div
                  whileHover="hover"
                  variants={{ hover: { y: -4, borderColor: 'rgba(58,111,247,0.6)' } }}
                  style={{
                    height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 18, overflow: 'hidden',
                    background: '#16181d', border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div style={{ aspectRatio: '1/1', overflow: 'hidden', background: 'var(--surface-grey)' }}>
                    {cat.image && (
                      <motion.img
                        src={cat.image} alt="" loading="lazy"
                        variants={{ hover: { scale: 1.06 } }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    )}
                  </div>
                  <div style={{ padding: '0.9rem 1rem 1rem', color: '#fff', flex: 1 }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: cat.count ? '#9db8ff' : 'rgba(255,255,255,0.6)' }}>
                      {countLabel(cat.count)}
                    </div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0.25rem 0 0.2rem', lineHeight: 1.25 }}>{cat.label}</h3>
                    {cat.blurb && <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.75)', margin: 0, lineHeight: 1.4 }}>{cat.blurb}</p>}
                    <motion.span variants={{ hover: { x: 4 } }} style={{ display: 'inline-block', marginTop: '0.6rem', fontSize: '0.85rem', fontWeight: 700 }}>
                      Shop →
                    </motion.span>
                  </div>
                </motion.div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerReveal>
      </div>
    </section>
  )
}
