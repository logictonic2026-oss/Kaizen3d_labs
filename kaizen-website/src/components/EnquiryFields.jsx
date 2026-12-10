import React from 'react'

// Form pieces shared by the Design Enquiry and Custom & Bulk request pages.

export function SectionLabel({ icon, label, sub }) {
  return (
    <div style={{ marginBottom: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{ fontSize: '1rem' }}>{icon}</span>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#8A929C' }}>{label}</span>
        <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)', marginLeft: '0.5rem' }} />
      </div>
      {sub && <p style={{ fontSize: '0.8rem', color: '#6B737C', marginLeft: '1.5rem', marginTop: '0.25rem' }}>{sub}</p>}
    </div>
  )
}

export function Field({ label, name, type, placeholder, value, onChange, required, ...rest }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
      <label htmlFor={`de-${name}`} style={{ fontSize: '0.75rem', fontWeight: 600, color: '#8A929C', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        {label}{required && <span style={{ color: '#3A6FF7', marginLeft: 2 }}>*</span>}
      </label>
      <input
        id={`de-${name}`} name={name} type={type} placeholder={placeholder} value={value} onChange={onChange} required={required} {...rest}
        style={{
          padding: '0.75rem 1rem', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
          color: '#F7F6F2', fontSize: '0.9rem', outline: 'none', transition: 'border-color 0.2s', fontFamily: 'inherit', boxSizing: 'border-box', width: '100%',
          colorScheme: 'dark',
        }}
        onFocus={e => e.target.style.borderColor = 'rgba(58,111,247,0.5)'} onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
      />
    </div>
  )
}

export function Spinner({ size = 16 }) {
  return (
    <span style={{
      width: size, height: size, border: '2px solid rgba(255,255,255,0.3)', borderTop: '2px solid #fff',
      borderRadius: '50%', display: 'inline-block', animation: 'de-spin 0.7s linear infinite',
    }}/>
  )
}
