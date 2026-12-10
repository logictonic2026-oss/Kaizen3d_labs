import React from 'react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div style={{ minHeight: '70vh', textAlign: 'center', padding: '140px 1.5rem 4rem' }}>
      <div style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--cobalt-blue)' }}>404</div>
      <h1 style={{ fontSize: '1.8rem', margin: '0.5rem 0 0.75rem' }}>Page not found</h1>
      <p style={{ color: 'var(--silver-grey)', margin: '0 0 1.75rem' }}>
        The page you're looking for doesn't exist or has moved.
      </p>
      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/" className="btn btn--primary">Go to home</Link>
        <Link to="/shop" className="btn btn--ghost">Browse the shop</Link>
      </div>
    </div>
  )
}
