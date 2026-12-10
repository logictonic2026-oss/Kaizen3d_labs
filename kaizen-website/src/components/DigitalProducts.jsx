import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Reveal } from './animations'
import LayerHelloCard from './LayerHelloCard'
import { cardPalette, defaultLetterColour } from '../../supabase/functions/_shared/layerhello.js'

const colour = (style) => cardPalette(style, defaultLetterColour(style))

// Three designs, three colourways, fanned like cards in a hand.
const FAN = [
  { design: 'line',    colour: 'blue',       rotate: -8, x: -28, y: -60, z: 1 },
  { design: 'wave',    colour: 'black-red',  rotate: 0,  x: 0,   y: 0,   z: 3 },
  { design: 'stripes', colour: 'white-blue', rotate: 8,  x: 28,  y: 60,  z: 2 },
]

export default function DigitalProducts() {
  return (
    <section id="digital-products" style={{ padding: '5rem 1.5rem', position: 'relative' }}>
      <div style={{
        maxWidth: 1200, margin: '0 auto', borderRadius: 28, overflow: 'hidden',
        border: '1px solid rgba(58,111,247,0.25)',
        background: 'radial-gradient(circle at 80% 30%, rgba(58,111,247,0.22), transparent 55%), linear-gradient(135deg, #0d1117 0%, #141a2a 100%)',
      }}>
        <div className="digital-products__grid">
          <div>
            <Reveal><span className="tag">Digital Products · New</span></Reveal>
            <Reveal delay={0.08}>
              <h2 style={{ fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 800, letterSpacing: '-0.02em', margin: '0.5rem 0 0.75rem' }}>
                LayerHello
              </h2>
            </Reveal>
            <Reveal delay={0.12}>
              <p style={{ color: 'var(--silver-grey)', fontSize: 'var(--text-base)', lineHeight: 1.6, maxWidth: 440, margin: '0 0 1.5rem' }}>
                A personalised digital card with your name on it. One tap, or a scan of its QR code,
                shares your details and your work. Pick a design, your colours and letter colour, add your logo if you like, and we print it for you.
              </p>
            </Reveal>
            <Reveal delay={0.16}>
              <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1.75rem' }}>
                <span style={{ fontSize: '2rem', fontWeight: 800 }}>₹489</span>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#22c55e' }}>[ Launching offer ]</span>
                <span style={{ color: 'var(--silver-grey)', textDecoration: 'line-through' }}>₹989</span>
              </div>
            </Reveal>
            <Reveal delay={0.2}>
              <Link to="/products/layer-hello" className="btn btn--primary" style={{ display: 'inline-flex', padding: '0.9rem 1.75rem', textDecoration: 'none' }}>
                Personalise yours →
              </Link>
            </Reveal>
          </div>

          <div style={{ position: 'relative', height: 'clamp(230px, 45vw, 360px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true">
            {FAN.map((card, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, y: 40, rotate: 0, x: 0 }}
                whileInView={{ opacity: 1, y: card.y, rotate: card.rotate, x: `${card.x}%` }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.7, delay: 0.1 * i, ease: [0.16, 1, 0.3, 1] }}
                style={{ position: 'absolute', width: 'min(300px, 62%)', zIndex: card.z }}>
                <LayerHelloCard design={card.design} colour={colour(card.colour)} name="YOUR NAME" />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
      <style>{`
        .digital-products__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; align-items: center; padding: clamp(2rem, 5vw, 3.5rem); }
        @media (max-width: 760px) { .digital-products__grid { grid-template-columns: 1fr; } }
      `}</style>
    </section>
  )
}
