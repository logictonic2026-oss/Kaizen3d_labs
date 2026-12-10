import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SectionLabel, Field, Spinner } from '../components/EnquiryFields'
import { ENQUIRY_IMAGE_TYPES, ENQUIRY_MAX_IMAGES, pickEnquiryImages, refusedImagesMessage, sendEnquiry } from '../lib/enquiry'

const REQUEST_TYPES = [
  { id: 'custom',    icon: '⚙️', label: 'Custom product',     desc: 'Your idea or design, printed for you. One piece or a few.' },
  { id: 'bulk',      icon: '📦', label: 'Bulk order',         desc: 'Our products or yours in quantity, for shops, events and resellers.' },
  { id: 'corporate', icon: '🎁', label: 'Corporate & gifting', desc: 'Branded gifts and LayerHello cards for your team or clients.' },
]

const INITIAL = {
  name: '', companyName: '', email: '', phone: '',
  address: '', city: '', pincode: '', country: 'India',
  quantity: '', neededBy: '', description: '',
}

const STEPS = [
  ['Send your request', 'Tell us what you need, how many, and by when. Photos or sketches help.'],
  ['We reply with a quote', 'Price, material, colours and timeline, usually within 48 hours.'],
  ['We print and deliver', 'Once you approve, we make it in our lab and ship it to you.'],
]

export default function CustomBulk() {
  const [type, setType] = useState('custom')
  const [form, setForm] = useState(INITIAL)
  const [images, setImages] = useState([])
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [message, setMessage] = useState('')
  const fileRef = useRef()
  const formRef = useRef()

  // Free the preview URLs when the page closes.
  const imagesRef = useRef(images)
  imagesRef.current = images
  useEffect(() => () => imagesRef.current.forEach(image => URL.revokeObjectURL(image.preview)), [])

  const change = (e) => setForm(previous => ({ ...previous, [e.target.name]: e.target.value }))

  const addImages = (files) => {
    const picked = pickEnquiryImages(files, images.length)
    const { accepted } = picked
    setMessage(refusedImagesMessage(picked))
    setImages(previous => [...previous, ...accepted.map(file => ({ file, preview: URL.createObjectURL(file) }))])
  }
  const removeImage = (index) => {
    URL.revokeObjectURL(images[index].preview)
    setImages(previous => previous.filter((_, i) => i !== index))
  }

  const chosen = REQUEST_TYPES.find(t => t.id === type)
  const sending = status === 'sending'

  const submit = async (e) => {
    e.preventDefault()
    if (sending) return
    setStatus('sending'); setMessage('')
    try {
      await sendEnquiry({
        requestType: `Custom & Bulk: ${chosen.label}`,
        subject: `New ${chosen.label} request from ${form.name}`,
        fields: {
          ...form,
          description: [
            form.quantity && `Quantity: ${form.quantity}`,
            form.neededBy && `Needed by: ${form.neededBy}`,
            form.description,
          ].filter(Boolean).join('\n'),
        },
        extra: { Quantity: form.quantity, 'Needed By': form.neededBy },
        images: images.map(image => image.file),
      })
      setStatus('sent')
      setForm(INITIAL)
      images.forEach(image => URL.revokeObjectURL(image.preview))
      setImages([])
    } catch (error) {
      console.error(error)
      setStatus('error')
      setMessage(`${error.message?.startsWith('We could not upload') ? error.message : 'We could not send your request.'} Please try again, or email us at orders@kaizen3dlabs.com.`)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--matte-black)', paddingTop: '110px', paddingBottom: '6rem' }}>
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 1.5rem' }}>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} style={{ marginBottom: '2.5rem' }}>
          <span className="tag">Custom & Bulk</span>
          <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.5rem)', fontWeight: 900, color: '#F7F6F2', lineHeight: 1.1, letterSpacing: '-0.03em', margin: '0.75rem 0 1rem' }}>
            Made to order, <span style={{ color: 'var(--cobalt-blue)' }}>in any quantity.</span>
          </h1>
          <p style={{ color: '#A7ADB5', fontSize: '1.1rem', maxWidth: 560, lineHeight: 1.6, margin: 0 }}>
            Need something that isn't in the shop, or many of something that is? Send a request and we'll reply with a quote.
          </p>
        </motion.div>

        {/* What we take on */}
        <div className="custom-bulk__types" role="radiogroup" aria-label="What do you need?">
          {REQUEST_TYPES.map(t => {
            const selected = t.id === type
            return (
              <button key={t.id} type="button" role="radio" aria-checked={selected}
                onClick={() => { setType(t.id); formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
                style={{
                  textAlign: 'left', padding: '1.25rem', borderRadius: 16, cursor: 'pointer', color: '#F7F6F2',
                  background: selected ? 'rgba(58,111,247,0.12)' : '#0e0e14',
                  border: `1px solid ${selected ? 'var(--cobalt-blue)' : 'rgba(255,255,255,0.08)'}`,
                  transition: 'border-color 0.2s, background 0.2s',
                }}>
                <div style={{ fontSize: '1.6rem', marginBottom: '0.6rem' }}>{t.icon}</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.3rem' }}>{t.label}</div>
                <div style={{ fontSize: '0.9rem', color: '#A7ADB5', lineHeight: 1.5 }}>{t.desc}</div>
              </button>
            )
          })}
        </div>

        {/* How it works */}
        <ol className="custom-bulk__steps">
          {STEPS.map(([title, text], i) => (
            <li key={title} style={{ display: 'flex', gap: '0.75rem' }}>
              <span style={{
                flexShrink: 0, width: 28, height: 28, borderRadius: '50%', background: 'var(--cobalt-blue)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 800,
              }}>{i + 1}</span>
              <div>
                <div style={{ fontWeight: 700, color: '#F7F6F2', marginBottom: '0.2rem' }}>{title}</div>
                <div style={{ fontSize: '0.9rem', color: '#A7ADB5', lineHeight: 1.5 }}>{text}</div>
              </div>
            </li>
          ))}
        </ol>

        {/* Request form */}
        <motion.form ref={formRef} onSubmit={submit} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }}
          style={{
            background: '#0e0e14', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 20,
            padding: 'clamp(1.5rem, 5vw, 2.5rem)', boxShadow: '0 20px 80px rgba(0,0,0,0.5)', scrollMarginTop: 100,
          }}>
          <AnimatePresence mode="wait">
            {status === 'sent' ? (
              <motion.div key="sent" role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ textAlign: 'center', padding: '2rem 0' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>✉️</div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#F7F6F2', marginBottom: '0.75rem' }}>Request sent</h2>
                <p style={{ color: '#A7ADB5', fontSize: '0.95rem', lineHeight: 1.6, maxWidth: 420, margin: '0 auto 1.5rem' }}>
                  Thank you. We'll review it and reply to your email with a quote, usually within 48 hours.
                </p>
                <button type="button" className="btn btn--primary" onClick={() => setStatus('idle')}>Send another request</button>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#F7F6F2', margin: '0 0 0.35rem' }}>Request a quote</h2>
                <p style={{ color: '#A7ADB5', fontSize: '0.95rem', margin: '0 0 2rem' }}>
                  Request type: <strong style={{ color: '#F7F6F2' }}>{chosen.label}</strong> (change it above).
                </p>

                <SectionLabel icon="📋" label="Your requirement" />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                  <Field label="Quantity" name="quantity" type="number" min="1" placeholder={type === 'custom' ? 'e.g. 1' : 'e.g. 200'} value={form.quantity} onChange={change} required />
                  <Field label="Needed by" name="neededBy" type="date" value={form.neededBy} onChange={change} />
                </div>
                <div style={{ marginBottom: '2rem' }}>
                  <label htmlFor="cb-description" style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#8A929C', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                    What do you need?<span style={{ color: '#3A6FF7', marginLeft: 2 }}>*</span>
                  </label>
                  <textarea id="cb-description" name="description" value={form.description} onChange={change} rows={5} required
                    placeholder="The product, size, colours, any text or logo, and how you'll use it..."
                    style={{
                      width: '100%', padding: '0.875rem 1rem', borderRadius: 12, background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.08)', color: '#F7F6F2', fontSize: '0.95rem', lineHeight: 1.6,
                      fontFamily: 'inherit', resize: 'vertical', outline: 'none', boxSizing: 'border-box',
                    }}
                    onFocus={e => e.target.style.borderColor = 'rgba(58,111,247,0.5)'} onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'} />
                </div>

                <SectionLabel icon="🖼" label="Reference images" sub={`Optional. Photos, sketches or your logo: PNG, JPG or WEBP, up to ${ENQUIRY_MAX_IMAGES} images, 5 MB each.`} />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: '0.75rem', marginBottom: '2rem' }}>
                  {images.map((image, i) => (
                    <div key={image.preview} style={{ position: 'relative', aspectRatio: '1', borderRadius: 10, overflow: 'hidden' }}>
                      <img src={image.preview} alt={image.file.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button type="button" aria-label={`Remove ${image.file.name}`} onClick={() => removeImage(i)} disabled={sending}
                        style={{
                          position: 'absolute', top: 5, right: 5, width: 24, height: 24, borderRadius: '50%', background: 'rgba(0,0,0,0.75)',
                          border: 'none', color: '#fff', fontSize: '0.7rem', cursor: 'pointer',
                        }}>✕</button>
                    </div>
                  ))}
                  {images.length < ENQUIRY_MAX_IMAGES && (
                    <button type="button" onClick={() => fileRef.current?.click()} disabled={sending}
                      style={{
                        aspectRatio: '1', borderRadius: 10, border: '2px dashed rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.02)',
                        color: '#A7ADB5', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: '0.8rem',
                      }}>
                      <span style={{ fontSize: '1.4rem' }}>+</span>Add image
                    </button>
                  )}
                  <input ref={fileRef} type="file" accept={ENQUIRY_IMAGE_TYPES.join(',')} multiple hidden onChange={e => { addImages(e.target.files); e.target.value = '' }} />
                </div>

                <SectionLabel icon="👤" label="Your details" />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                  <Field label="Name" name="name" type="text" placeholder="e.g. Arjun Sharma" value={form.name} onChange={change} required autoComplete="name" />
                  <Field label="Company (optional)" name="companyName" type="text" placeholder="Your company" value={form.companyName} onChange={change} autoComplete="organization" />
                  <Field label="Email" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={change} required autoComplete="email" />
                  <Field label="Mobile number" name="phone" type="tel" placeholder="+91 98765 43210" value={form.phone} onChange={change} required autoComplete="tel" />
                </div>

                <SectionLabel icon="📍" label="Delivery location" />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                  <Field label="City" name="city" type="text" placeholder="e.g. Hyderabad" value={form.city} onChange={change} required autoComplete="address-level2" />
                  <Field label="Pincode" name="pincode" type="text" placeholder="500001" value={form.pincode} onChange={change} autoComplete="postal-code" />
                  <Field label="Country" name="country" type="text" value={form.country} onChange={change} autoComplete="country-name" />
                </div>

                {message && (
                  <p role="alert" style={{
                    padding: '0.875rem 1rem', borderRadius: 10, margin: '0 0 1.25rem', background: 'rgba(244,67,54,0.08)',
                    border: '1px solid rgba(244,67,54,0.25)', color: '#f87171', fontSize: '0.9rem',
                  }}>{message}</p>
                )}

                <button type="submit" className="btn btn--primary" disabled={sending}
                  style={{ width: '100%', justifyContent: 'center', padding: '1rem', fontSize: '1rem', opacity: sending ? 0.7 : 1 }}>
                  {sending ? <><Spinner /> Sending request...</> : 'Send request'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.form>
      </div>
      <style>{'@keyframes de-spin { to { transform: rotate(360deg); } }'}</style>
    </div>
  )
}
