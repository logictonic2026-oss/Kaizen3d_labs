import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '../supabase'
import { useCart } from '../context/CartContext'
import LayerHelloCard from '../components/LayerHelloCard'
import { LOGO_TYPES, logoFileError, makeLogoMask } from '../lib/logoMask'
import {
  LAYERHELLO_SLUG, LAYERHELLO_DESIGNS, LAYERHELLO_COLOURS, LAYERHELLO_STYLES, LAYERHELLO_NAME_MAX,
  LAYERHELLO_LOGO_PRICE, LAYERHELLO_LOGO_BUCKET, LAYERHELLO_CARD_MM, LAYERHELLO_LOGO_MAX_MM,
  cardNameError, cardPalette, contrastColours, defaultLetterColour, normaliseCardName,
  parseLayerHelloOptions, styleById, styleForDesign,
} from '../../supabase/functions/_shared/layerhello.js'
import {
  LAYERHELLO_LAUNCH_PRICE, LAYERHELLO_ORIGINAL_PRICE, LAYERHELLO_STEPS, LAYERHELLO_AUDIENCE, LAYERHELLO_FAQ,
} from '../seo/config'

// Shown until the product row loads; checkout always uses the database price.
const LAUNCH_PRICE = LAYERHELLO_LAUNCH_PRICE
const ORIGINAL_PRICE = LAYERHELLO_ORIGINAL_PRICE
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)

const hexOf = (id) => LAYERHELLO_COLOURS.find(c => c.id === id)?.hex

const FEATURES = [
  ['Your name on the card', 'Printed layer by layer in our own lab, in the design and colours you pick.'],
  ['Your profile behind it', 'Role, bio, your projects with links, and a persona: Professional, Founder, Creator, Freelancer or Business.'],
  ['Tap or scan', 'Tap the card on a phone, or scan the QR code printed on it. No app needed.'],
  ['Saved in one click', 'They save your contact and see your work straight away.'],
  ['One-time payment', 'No yearly fee. Free shipping across India.'],
]

const choiceStyle = (selected, disabled) => ({
  borderRadius: 12, cursor: disabled ? 'not-allowed' : 'pointer', minWidth: 0,
  opacity: disabled ? 0.35 : 1,
  background: selected ? 'rgba(58,111,247,0.12)' : 'rgba(255,255,255,0.03)',
  border: selected ? '1.5px solid var(--cobalt-blue)' : '1px solid rgba(255,255,255,0.1)',
  color: selected ? 'var(--warm-white)' : 'var(--silver-grey)', transition: 'all 0.2s',
})

const groupLabel = {
  fontSize: '0.75rem', fontWeight: 700, color: 'var(--silver-grey)', textTransform: 'uppercase',
  letterSpacing: '0.08em', marginBottom: '0.5rem',
}

function StepLabel({ n, children, note }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.85rem' }}>
      <span style={{
        width: 24, height: 24, borderRadius: '50%', background: 'var(--cobalt-blue)', color: '#fff', flexShrink: 0,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800,
      }}>{n}</span>
      <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: 'var(--warm-white)' }}>{children}</h2>
      {note && <span style={{ fontSize: '0.85rem', color: 'var(--silver-grey)' }}>{note}</span>}
    </div>
  )
}

function Dot({ fill, split, size = 34 }) {
  return (
    <span style={{
      width: size, height: size, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.25)', flexShrink: 0,
      background: split ? `linear-gradient(135deg, ${fill} 0 50%, ${split} 50% 100%)` : fill,
    }} />
  )
}

/** Row of the 4 print colours; the card's own colour is disabled. */
function ColourRow({ value, onChange, styleId, label }) {
  const allowed = contrastColours(styleId).map(c => c.id)
  return (
    <div role="radiogroup" aria-label={label} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
      {LAYERHELLO_COLOURS.map(c => {
        const disabled = !allowed.includes(c.id)
        const selected = c.id === value
        return (
          <button key={c.id} type="button" role="radio" aria-checked={selected} disabled={disabled}
            title={disabled ? `${c.label} is the card colour` : c.label} onClick={() => onChange(c.id)}
            style={{ ...choiceStyle(selected, disabled), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.55rem 0.4rem' }}>
            <Dot fill={c.hex} size={20} />
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{c.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export default function LayerHello() {
  const { addToCart } = useCart()
  const [product, setProduct] = useState(null)
  const [loadState, setLoadState] = useState('loading') // loading | ready | missing
  const [design, setDesign] = useState('wave')
  const [styleId, setStyleId] = useState('black-red')
  const [letters, setLetters] = useState('white')
  const [name, setName] = useState('')
  const [touched, setTouched] = useState(false)
  const [withLogo, setWithLogo] = useState(false)
  const [logo, setLogo] = useState(null) // { file, maskUrl, width, height, path? }
  const [logoColour, setLogoColour] = useState('white')
  const [logoMsg, setLogoMsg] = useState('')
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState('')
  const [zoomed, setZoomed] = useState(null)
  const [added, setAdded] = useState(false)
  const fileInput = useRef(null)

  useEffect(() => {
    let current = true
    supabase.from('products').select('*').eq('slug', LAYERHELLO_SLUG).eq('is_active', true).maybeSingle()
      .then(({ data }) => {
        if (!current) return
        setProduct(data ?? null)
        setLoadState(data ? 'ready' : 'missing')
      })
    return () => { current = false }
  }, [])

  // Picking a card colour that matches the letters or logo moves them to a readable colour.
  const chooseStyle = (id) => {
    setStyleId(id)
    const base = styleById(id).base
    if (letters === base) setLetters(defaultLetterColour(id))
    if (logoColour === base) setLogoColour(defaultLetterColour(id))
  }

  // Stripes come in single colour only, Wave in multi-colour only: move to the closest style that fits.
  const chooseDesign = (id) => {
    setDesign(id)
    const fitting = styleForDesign(id, styleId)
    if (fitting !== styleId) chooseStyle(fitting)
  }

  const onLogoFile = async (file) => {
    setLogoMsg('')
    if (!file) return
    const error = logoFileError(file)
    if (error) { setLogoMsg(error); return }
    try {
      const { maskUrl, width, height } = await makeLogoMask(file)
      setLogo({ file, maskUrl, width, height })
      setWithLogo(true)
    } catch (e) {
      setLogoMsg(e.message)
    }
  }

  const designInfo = LAYERHELLO_DESIGNS.find(d => d.id === design)
  const style = styleById(styleId)
  const palette = cardPalette(styleId, letters, logoColour)
  const printedName = normaliseCardName(name)
  const nameError = cardNameError(name)
  const showLogo = withLogo && logo
  const basePrice = product ? Number(product.price) : LAUNCH_PRICE
  const price = basePrice + (showLogo ? LAYERHELLO_LOGO_PRICE : 0)
  const originalPrice = product?.original_price ? Number(product.original_price) : ORIGINAL_PRICE
  const offerLabel = product?.discount_label || 'Launching offer'

  const handleAdd = async () => {
    setTouched(true)
    setAddError('')
    if (!product) return
    if (withLogo && !logo) { setAddError('Upload your logo, or switch the logo off.'); return }
    const draft = { design, style: styleId, letters, name }
    const check = parseLayerHelloOptions(draft)
    if (check.error) { setAddError(check.error); return }

    setAdding(true)
    try {
      let logoPath = null
      if (showLogo) {
        logoPath = logo.path
        if (!logoPath) {
          logoPath = `logos/${crypto.randomUUID()}.${EXT[logo.file.type]}`
          const { error } = await supabase.storage.from(LAYERHELLO_LOGO_BUCKET)
            .upload(logoPath, logo.file, { contentType: logo.file.type, upsert: false })
          if (error) throw new Error('Your logo could not be uploaded. Please try again.')
          setLogo(current => current && current.file === logo.file ? { ...current, path: logoPath } : current)
        }
      }
      const parsed = parseLayerHelloOptions(logoPath ? { ...draft, logo: { path: logoPath, colour: logoColour } } : draft)
      if (parsed.error) throw new Error(parsed.error)
      const { options, summary, extra } = parsed
      const letterLabel = LAYERHELLO_COLOURS.find(c => c.id === options.letters).label
      addToCart({
        ...product,
        price: Number(product.price) + extra,
        cartKey: [product.id, options.design, options.style, options.letters, options.name, options.logo?.path, options.logo?.colour].join('|'),
        subtitle: `${designInfo.label} · ${style.label} · ${letterLabel} letters · ${options.name}${options.logo ? ' · with logo' : ''}`,
        orderName: `${product.name} (${summary})`,
        image: designInfo.photo,
        options,
      })
      setAdded(true)
      setTimeout(() => setAdded(false), 2500)
    } catch (e) {
      setAddError(e.message)
    } finally {
      setAdding(false)
    }
  }

  return (
    <div style={{ paddingTop: '110px', paddingBottom: '5rem', minHeight: '100vh' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 1.5rem' }}>
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" style={{ fontSize: 'var(--text-xs)', color: 'var(--silver-grey)', marginBottom: '1.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/shop" style={{ color: 'inherit' }}>Shop</Link><span>/</span>
          <Link to="/collections/digital-products" style={{ color: 'inherit' }}>Digital Products</Link><span>/</span>
          <span style={{ color: 'var(--warm-white)' }}>LayerHello</span>
        </nav>

        <div className="layerhello__grid">
          {/* ── Preview column ── */}
          <div className="layerhello__preview">
            <div style={{
              borderRadius: 24, padding: 'clamp(1.5rem, 4vw, 3rem)',
              background: 'radial-gradient(circle at 30% 20%, rgba(58,111,247,0.18), transparent 60%), repeating-linear-gradient(45deg, rgba(255,255,255,0.07) 0 10px, transparent 10px 20px), var(--surface-grey, #1a1a1a)',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'clamp(220px, 40vw, 380px)',
            }}>
              <AnimatePresence mode="wait">
                <motion.div key={design}
                  initial={{ opacity: 0, rotateY: -25, scale: 0.94 }} animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                  exit={{ opacity: 0, rotateY: 25, scale: 0.94 }} transition={{ duration: 0.35 }}
                  style={{ width: '100%', maxWidth: 460 }}>
                  <LayerHelloCard design={design} colour={palette} name={printedName} logo={showLogo ? logo : null} />
                </motion.div>
              </AnimatePresence>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--silver-grey)', marginTop: '0.75rem', textAlign: 'center' }}>
              Live preview at actual proportions: {LAYERHELLO_CARD_MM.width} × {LAYERHELLO_CARD_MM.height} mm. Your card is 3D printed, so the finish will look like the photos below.
            </p>

            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '1.75rem 0 0.75rem', color: 'var(--warm-white)' }}>Real products from Kaizen 3D Labs</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
              {LAYERHELLO_DESIGNS.map(d => (
                <button key={d.id} type="button" onClick={() => setZoomed(d.photo)}
                  style={{ padding: 0, border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, overflow: 'hidden', cursor: 'zoom-in', background: 'none', aspectRatio: '1', position: 'relative' }}>
                  <img src={d.photo} alt={`LayerHello ${d.label} design NFC visiting card, 3D printed`} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  <span style={{ position: 'absolute', left: 8, bottom: 8, background: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>{d.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ── Options column ── */}
          <div>
            <span className="tag">Digital Products</span>
            <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 800, letterSpacing: '-0.02em', margin: '0.5rem 0 0' }}>
              LayerHello
              <span style={{ display: 'block', color: 'var(--cobalt-blue)', fontWeight: 600, fontSize: 'var(--text-sm)', letterSpacing: '0.06em', textTransform: 'uppercase', marginTop: '0.25rem' }}>
                Personalised digital visiting card
              </span>
            </h1>

            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.6rem', margin: '1.25rem 0 1.5rem' }}>
              <span style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--warm-white)' }}>{formatINR(basePrice)}</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#22c55e', letterSpacing: '0.03em' }}>[ {offerLabel} ]</span>
              {originalPrice > basePrice && (
                <span style={{ fontSize: '1.1rem', color: 'var(--silver-grey)', textDecoration: 'line-through' }}>{formatINR(originalPrice)}</span>
              )}
            </div>

            <p style={{ color: 'var(--silver-grey)', lineHeight: 1.6, margin: '0 0 2rem' }}>
              Your name on the card, your profile behind it. One tap shares your details and the work you are proud of,
              so nobody has to wait while you dig through your phone.
            </p>

            {/* Step 1: design */}
            <section style={{ marginBottom: '1.75rem' }}>
              <StepLabel n={1}>Choose a design</StepLabel>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem' }}>
                {LAYERHELLO_DESIGNS.map(d => {
                  const selected = d.id === design
                  const thumbStyle = styleForDesign(d.id, styleId)
                  const readable = (c) => c === styleById(thumbStyle).base ? defaultLetterColour(thumbStyle) : c
                  const thumbPalette = thumbStyle === styleId ? palette : cardPalette(thumbStyle, readable(letters), readable(logoColour))
                  return (
                    <button key={d.id} type="button" onClick={() => chooseDesign(d.id)} aria-pressed={selected} aria-label={`${d.label} design`}
                      style={{ ...choiceStyle(selected), padding: '0.75rem 0.5rem 0.6rem', borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ height: 78, display: 'flex', alignItems: 'center' }}>
                        <div style={{ width: 104 }}>
                          <LayerHelloCard design={d.id} colour={thumbPalette} name={printedName} logo={showLogo ? logo : null} title={`${d.label} design`} style={{ filter: 'none' }} />
                        </div>
                      </div>
                      <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>{d.label}</span>
                    </button>
                  )
                })}
              </div>
            </section>

            {/* Step 2: card colours */}
            <section style={{ marginBottom: '1.75rem' }}>
              <StepLabel n={2}>Choose card colours</StepLabel>
              {/* Only the colour groups this design is made in are shown. */}
              {[['Single colour', 'single'], ['Multi-colour', 'multi']].filter(([, group]) => designInfo.groups.includes(group)).map(([label, group]) => (
                <div key={group} style={{ marginBottom: '0.85rem' }}>
                  <div style={groupLabel}>{label}</div>
                  <div role="radiogroup" aria-label={label} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                    {LAYERHELLO_STYLES.filter(s => s.group === group).map(s => (
                      <button key={s.id} type="button" role="radio" aria-checked={s.id === styleId}
                        title={s.label} onClick={() => chooseStyle(s.id)}
                        style={{ ...choiceStyle(s.id === styleId), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem', padding: '0.6rem 0.4rem' }}>
                        <Dot fill={hexOf(s.base)} split={s.accent !== s.base ? hexOf(s.accent) : null} />
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, textAlign: 'center', lineHeight: 1.2 }}>{s.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <p style={{ fontSize: '0.85rem', color: 'var(--silver-grey)', margin: 0 }}>
                {designInfo.groupNote
                  ?? "Single colour: the design is raised in the card's own colour. Multi-colour: the design is printed in the second colour."}
              </p>
            </section>

            {/* Step 3: letter colour */}
            <section style={{ marginBottom: '1.75rem' }}>
              <StepLabel n={3}>Choose the letter colour</StepLabel>
              <ColourRow value={letters} onChange={setLetters} styleId={styleId} label="Letter colour" />
            </section>

            {/* Step 4: name */}
            <section style={{ marginBottom: '1.75rem' }}>
              <StepLabel n={4}>Name to print on your card</StepLabel>
              <input
                id="layerhello-name" type="text" value={name} maxLength={LAYERHELLO_NAME_MAX + 2}
                onChange={e => setName(e.target.value.toUpperCase().replace(/[^A-Z ]/g, ''))} onBlur={() => setTouched(true)}
                placeholder="YOUR NAME" autoComplete="name" autoCapitalize="characters" spellCheck={false}
                aria-invalid={touched && !!nameError} aria-describedby="layerhello-name-help"
                style={{
                  width: '100%', padding: '0.9rem 1rem', borderRadius: 12, fontSize: '1rem', letterSpacing: '0.06em',
                  background: 'rgba(255,255,255,0.04)', color: 'var(--warm-white)', outline: 'none',
                  border: touched && nameError ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.15)',
                }}
              />
              <div id="layerhello-name-help" style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', fontSize: '0.8rem', marginTop: '0.4rem' }}>
                <span style={{ color: touched && nameError ? '#ef4444' : 'var(--silver-grey)' }}>
                  {touched && nameError ? nameError : 'Capital letters A to Z and spaces only.'}
                </span>
                <span style={{ color: printedName.length > LAYERHELLO_NAME_MAX ? '#ef4444' : 'var(--silver-grey)', flexShrink: 0 }}>
                  {printedName.length}/{LAYERHELLO_NAME_MAX}
                </span>
              </div>
            </section>

            {/* Step 5: logo (add-on) */}
            <section style={{ marginBottom: '1.75rem' }}>
              <StepLabel n={5} note={`Optional · +${formatINR(LAYERHELLO_LOGO_PRICE)} per card`}>Add your logo</StepLabel>
              <div role="radiogroup" aria-label="Logo" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.75rem' }}>
                {[[false, 'No logo'], [true, `Add logo (+${formatINR(LAYERHELLO_LOGO_PRICE)})`]].map(([value, label]) => (
                  <button key={label} type="button" role="radio" aria-checked={withLogo === value}
                    onClick={() => { setWithLogo(value); if (value && !logo) fileInput.current?.click() }}
                    style={{ ...choiceStyle(withLogo === value), padding: '0.7rem', fontSize: '0.9rem', fontWeight: 700 }}>
                    {label}
                  </button>
                ))}
              </div>
              <input ref={fileInput} type="file" accept={LOGO_TYPES.join(',')} hidden
                onChange={e => { onLogoFile(e.target.files?.[0]); e.target.value = '' }} />
              {withLogo && (
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    {logo && (
                      <span style={{ width: 56, height: 56, borderRadius: 10, background: palette.base, border: '1px solid rgba(255,255,255,0.15)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 6 }}>
                        <span style={{
                          width: '100%', height: '100%', background: palette.logo,
                          WebkitMaskImage: `url(${logo.maskUrl})`, maskImage: `url(${logo.maskUrl})`,
                          WebkitMaskSize: 'contain', maskSize: 'contain', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
                          WebkitMaskPosition: 'center', maskPosition: 'center',
                        }} />
                      </span>
                    )}
                    <button type="button" onClick={() => fileInput.current?.click()}
                      style={{ ...choiceStyle(false), padding: '0.6rem 1rem', fontSize: '0.9rem', fontWeight: 700 }}>
                      {logo ? 'Change logo' : 'Upload logo'}
                    </button>
                    <span style={{ fontSize: '0.8rem', color: 'var(--silver-grey)' }}>PNG preferred. JPG or WEBP also work. Max 5 MB.</span>
                  </div>
                  {logoMsg && <p style={{ color: '#ef4444', fontSize: '0.85rem', margin: 0 }}>{logoMsg}</p>}
                  <div>
                    <div style={groupLabel}>Logo colour</div>
                    <ColourRow value={logoColour} onChange={setLogoColour} styleId={styleId} label="Logo colour" />
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--silver-grey)', margin: 0 }}>
                    Use a logo on a plain or transparent background (a PNG works best). It is printed in one colour, above your name, at up to {LAYERHELLO_LOGO_MAX_MM.width} × {LAYERHELLO_LOGO_MAX_MM.height} mm. Simple, bold logos print best.
                  </p>
                </div>
              )}
            </section>

            {/* Add to cart */}
            <button type="button" className="btn btn--primary" onClick={handleAdd} disabled={loadState !== 'ready' || adding}
              style={{ width: '100%', justifyContent: 'center', padding: '1rem', fontSize: '1rem', opacity: loadState === 'ready' ? 1 : 0.6, cursor: loadState === 'ready' && !adding ? 'pointer' : 'not-allowed' }}>
              {loadState === 'loading' ? 'Loading…'
                : loadState === 'missing' ? 'Orders opening soon'
                : adding ? 'Uploading your logo…'
                : added ? 'Added to cart ✓'
                : `Add to Cart · ${formatINR(price)}`}
            </button>
            {showLogo && loadState === 'ready' && (
              <p style={{ fontSize: '0.85rem', color: 'var(--silver-grey)', marginTop: '0.5rem', textAlign: 'center' }}>
                {formatINR(basePrice)} card + {formatINR(LAYERHELLO_LOGO_PRICE)} logo
              </p>
            )}
            {addError && <p role="alert" style={{ color: '#ef4444', fontSize: 'var(--text-sm)', marginTop: '0.6rem', textAlign: 'center' }}>{addError}</p>}
            {loadState === 'missing' && (
              <p style={{ fontSize: '0.85rem', color: 'var(--silver-grey)', marginTop: '0.6rem', textAlign: 'center' }}>
                Online orders for LayerHello are not open yet. <Link to="/contact" style={{ color: 'var(--cobalt-blue)' }}>Contact us</Link> to order now.
              </p>
            )}

            {/* What you get */}
            <ul style={{ listStyle: 'none', padding: 0, margin: '2.25rem 0 0', display: 'grid', gap: '0.9rem' }}>
              {FEATURES.map(([title, text]) => (
                <li key={title} style={{ display: 'flex', gap: '0.75rem' }}>
                  <span aria-hidden="true" style={{ color: '#22c55e', fontWeight: 800 }}>✓</span>
                  <span style={{ fontSize: '0.95rem', color: 'var(--silver-grey)', lineHeight: 1.5 }}>
                    <strong style={{ color: 'var(--warm-white)' }}>{title}.</strong> {text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* About the card: how it works, who it is for, questions */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '4.5rem 1.5rem 0', display: 'grid', gap: '4rem' }}>
        <section aria-labelledby="lh-how">
          <h2 id="lh-how" className="layerhello__h2">How it works</h2>
          <ol className="layerhello__steps">
            {LAYERHELLO_STEPS.map(([title, text], i) => (
              <li key={title}>
                <span className="layerhello__num" aria-hidden="true">{i + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="lh-for">
          <h2 id="lh-for" className="layerhello__h2">One card, the profile that fits you</h2>
          <p className="layerhello__lead">Pick the profile type that fits how you work. Switch it any time; the card stays the same.</p>
          <ul className="layerhello__audience">
            {LAYERHELLO_AUDIENCE.map(([title, text]) => (
              <li key={title}><h3>{title}</h3><p>{text}</p></li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="lh-faq">
          <h2 id="lh-faq" className="layerhello__h2">Questions</h2>
          <div className="layerhello__faq">
            {LAYERHELLO_FAQ.map(([q, a, link]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}{link && <> <Link to={link[1]}>{link[0]}</Link></>}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      {/* Photo lightbox */}
      <AnimatePresence>
        {zoomed && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoomed(null)}
            style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(0,0,0,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', cursor: 'zoom-out' }}>
            <img src={zoomed} alt="LayerHello personalised NFC visiting card" style={{ maxWidth: '100%', maxHeight: '90vh', objectFit: 'contain', borderRadius: 8 }} />
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .layerhello__grid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: clamp(2rem, 5vw, 4rem); align-items: start; }
        .layerhello__preview { position: sticky; top: 100px; }
        .layerhello__h2 { font-size: clamp(1.5rem, 3vw, 2rem); font-weight: 800; letter-spacing: -0.02em; margin: 0 0 1.25rem; color: var(--warm-white); }
        .layerhello__lead { color: var(--silver-grey); margin: -0.5rem 0 1.25rem; }
        .layerhello__steps, .layerhello__audience { list-style: none; padding: 0; margin: 0; display: grid; gap: 1rem; }
        .layerhello__steps { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .layerhello__audience { grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); }
        .layerhello__steps li, .layerhello__audience li { padding: 1.25rem; border-radius: 16px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); }
        .layerhello__steps h3, .layerhello__audience h3 { font-size: 1.05rem; font-weight: 700; margin: 0 0 0.4rem; color: var(--warm-white); }
        .layerhello__steps p, .layerhello__audience p { font-size: 0.95rem; line-height: 1.55; margin: 0; color: var(--silver-grey); }
        .layerhello__num { width: 28px; height: 28px; border-radius: 50%; background: var(--cobalt-blue); color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 800; margin-bottom: 0.75rem; }
        .layerhello__faq { display: grid; gap: 0.6rem; max-width: 860px; }
        .layerhello__faq details { border-radius: 14px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); padding: 0 1.25rem; }
        .layerhello__faq summary { cursor: pointer; padding: 1rem 0; font-weight: 700; color: var(--warm-white); }
        .layerhello__faq details p { margin: 0 0 1rem; color: var(--silver-grey); line-height: 1.6; }
        .layerhello__faq a { color: var(--cobalt-blue); }
        @media (max-width: 860px) {
          .layerhello__grid { grid-template-columns: minmax(0, 1fr); }
          .layerhello__preview { position: static; }
          .layerhello__steps { grid-template-columns: minmax(0, 1fr); }
        }
      `}</style>
    </div>
  )
}
