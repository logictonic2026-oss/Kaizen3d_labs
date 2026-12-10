import React from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/animations'
import Philosophy from '../components/Philosophy'
import Capabilities from '../components/Capabilities'
import Values from '../components/Values'

export default function About() {
  return (
    <div style={{ paddingTop: '120px' }}>
      <section style={{ maxWidth: 820, margin: '0 auto', padding: '0 1.5rem 2rem', textAlign: 'center' }}>
        <Reveal>
          <span className="tag">About Kaizen 3D Labs</span>
        </Reveal>
        <Reveal delay={0.1}>
          <h1 className="section-title" style={{ margin: '1rem auto', maxWidth: 'none' }}>
            If it can be imagined, it can be printed.
          </h1>
        </Reveal>
        <Reveal delay={0.2}>
          <p style={{ color: 'var(--silver-grey)', fontSize: '1.05rem', lineHeight: 1.7, margin: '0 0 1.75rem' }}>
            Kaizen 3D Labs is a 3D design and printing studio in Hosur, Tamil Nadu. We bring people and
            ideas together to design and create anything that can be imagined, from personalised products
            in our shop to custom parts and bulk orders made for you. Kaizen is the idea of getting a little
            better every day, and that is how we work.
          </p>
        </Reveal>
        <Reveal delay={0.3}>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/shop" className="btn btn--primary">Shop products</Link>
            <Link to="/custom-bulk" className="btn btn--ghost">Request custom or bulk</Link>
          </div>
        </Reveal>
      </section>
      <Philosophy />
      <Capabilities />
      <Values />
    </div>
  )
}
