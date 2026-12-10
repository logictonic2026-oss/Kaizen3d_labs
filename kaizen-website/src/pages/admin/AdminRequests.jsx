import React, { useEffect, useState } from 'react'
import AdminLayout from '../../components/admin/AdminLayout'
import { supabase } from '../../supabase'
import { ENQUIRY_BUCKET } from '../../lib/enquiry'

// Custom & Bulk and design requests (table design_enquiries).
const STATUSES = ['pending', 'replied', 'quoted', 'won', 'closed']

const STATUS_STYLE = {
  pending: { bg: 'rgba(234,179,8,0.1)',   text: '#eab308', border: 'rgba(234,179,8,0.3)' },
  replied: { bg: 'rgba(59,130,246,0.1)',  text: '#3b82f6', border: 'rgba(59,130,246,0.3)' },
  quoted:  { bg: 'rgba(168,85,247,0.1)',  text: '#a855f7', border: 'rgba(168,85,247,0.3)' },
  won:     { bg: 'rgba(34,197,94,0.1)',   text: '#22c55e', border: 'rgba(34,197,94,0.3)' },
  closed:  { bg: 'rgba(148,163,184,0.1)', text: '#94a3b8', border: 'rgba(148,163,184,0.3)' },
}

const label = { fontSize: '0.7rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }
const text = { fontSize: '0.85rem', color: '#94a3b8', lineHeight: 1.6 }

// Stored files: [{ path, name }] (older rows may hold plain paths or nothing).
const filesOf = (request) => (Array.isArray(request.images) ? request.images : [])
  .map(file => (typeof file === 'string' ? { path: file, name: file.split('/').pop() } : file))
  .filter(file => file?.path)

function StatusSelect({ request, onUpdated }) {
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const value = request.status || 'pending'
  const sc = STATUS_STYLE[value] || STATUS_STYLE.pending

  const change = async (e) => {
    const status = e.target.value
    setSaving(true); setFailed(false)
    const { error } = await supabase.from('design_enquiries').update({ status }).eq('id', request.id)
    setSaving(false)
    if (error) setFailed(true)
    else onUpdated(request.id, status)
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <select value={value} onChange={change} disabled={saving} aria-label="Request status"
        style={{
          padding: '0.3rem 0.6rem', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, textTransform: 'capitalize',
          background: sc.bg, color: sc.text, border: `1px solid ${sc.border}`, cursor: 'pointer', outline: 'none',
        }}>
        {STATUSES.map(s => <option key={s} value={s} style={{ background: '#111118', color: '#e2e8f0' }}>{s}</option>)}
      </select>
      {failed && <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>Not saved</span>}
    </div>
  )
}

// Signed links last an hour; the bucket itself is private.
function RequestFiles({ files }) {
  const [links, setLinks] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    supabase.storage.from(ENQUIRY_BUCKET).createSignedUrls(files.map(f => f.path), 3600).then(({ data, error: e }) => {
      if (!live) return
      if (e) setError('Could not open the files.')
      else setLinks(data)
    })
    return () => { live = false }
  }, [files])

  if (error) return <div style={{ ...text, color: '#ef4444' }}>{error}</div>
  if (!links) return <div style={text}>Loading files…</div>
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
      {links.map((link, i) => (
        <a key={files[i].path} href={link.signedUrl} target="_blank" rel="noreferrer" title={`Open ${files[i].name}`}
          style={{ display: 'block', width: 110, textDecoration: 'none' }}>
          <img src={link.signedUrl} alt={files[i].name}
            style={{ width: 110, height: 110, objectFit: 'cover', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', display: 'block' }} />
          <span style={{ display: 'block', fontSize: '0.7rem', color: '#64748b', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{files[i].name}</span>
        </a>
      ))}
    </div>
  )
}

function RequestRow({ request, onUpdated }) {
  const [open, setOpen] = useState(false)
  const files = filesOf(request)

  return (
    <>
      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }} onClick={() => setOpen(v => !v)}>
        <td style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: '0.875rem' }}>{request.name}</div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 2 }}>{request.company_name || request.email}</div>
        </td>
        <td style={{ padding: '1rem 1.25rem', fontSize: '0.85rem', color: '#cbd5e1' }}>{request.request_type}</td>
        <td style={{ padding: '1rem 1.25rem', fontSize: '0.85rem', color: '#94a3b8' }}>{files.length ? `📎 ${files.length}` : '—'}</td>
        <td style={{ padding: '1rem 1.25rem' }} onClick={e => e.stopPropagation()}>
          <StatusSelect request={request} onUpdated={onUpdated} />
        </td>
        <td style={{ padding: '1rem 1.25rem', fontSize: '0.8rem', color: '#64748b', whiteSpace: 'nowrap' }}>
          {new Date(request.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
        </td>
        <td style={{ padding: '1rem 1.25rem', fontSize: '0.8rem', color: '#6366f1', whiteSpace: 'nowrap' }}>{open ? '▲ Hide' : '▼ Details'}</td>
      </tr>
      {open && (
        <tr style={{ background: 'rgba(99,102,241,0.03)', borderBottom: '1px solid rgba(99,102,241,0.1)' }}>
          <td colSpan={6} style={{ padding: '1rem 1.25rem 1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={label}>Contact</div>
                <div style={text}>
                  📞 <a href={`tel:${request.phone}`} style={{ color: '#94a3b8' }}>{request.phone}</a><br />
                  ✉ <a href={`mailto:${request.email}`} style={{ color: '#94a3b8' }}>{request.email}</a>
                  {request.company_name && <><br />🏢 {request.company_name}</>}
                </div>
              </div>
              <div>
                <div style={label}>Location</div>
                <div style={text}>
                  {[request.address, request.city, request.pincode, request.country].filter(Boolean).join(', ') || '—'}
                </div>
              </div>
            </div>
            <div style={label}>Request</div>
            <p style={{ ...text, whiteSpace: 'pre-wrap', margin: '0 0 1.25rem', color: '#cbd5e1' }}>{request.description || 'No description.'}</p>
            {files.length > 0 && (
              <>
                <div style={label}>Reference images</div>
                <RequestFiles files={files} />
              </>
            )}
          </td>
        </tr>
      )}
    </>
  )
}

export default function AdminRequests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    supabase.from('design_enquiries').select('*').order('created_at', { ascending: false }).then(({ data, error }) => {
      if (error) setLoadError('Could not load requests.')
      setRequests(data || [])
      setLoading(false)
    })
  }, [])

  const handleUpdated = (id, status) => setRequests(previous => previous.map(r => (r.id === id ? { ...r, status } : r)))

  const term = search.trim().toLowerCase()
  const filtered = requests.filter(r =>
    (filter === 'all' || (r.status || 'pending') === filter) &&
    (!term || [r.name, r.email, r.company_name, r.phone].some(v => v?.toLowerCase().includes(term))))
  const counts = Object.fromEntries(STATUSES.map(s => [s, requests.filter(r => (r.status || 'pending') === s).length]))

  return (
    <AdminLayout title="Requests">
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {[['all', requests.length], ...STATUSES.map(s => [s, counts[s]])].map(([value, count]) => (
          <button key={value} type="button" onClick={() => setFilter(value)}
            style={{
              padding: '0.4rem 1rem', borderRadius: 100, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize',
              border: filter === value ? '1px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.08)',
              background: filter === value ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.04)',
              color: filter === value ? '#818cf8' : '#64748b',
            }}>
            {value} <span style={{ opacity: 0.7 }}>({count})</span>
          </button>
        ))}
      </div>

      <input type="search" placeholder="Search by name, email, company or phone…" value={search} onChange={e => setSearch(e.target.value)}
        aria-label="Search requests"
        style={{
          width: '100%', maxWidth: 360, padding: '0.625rem 1rem', borderRadius: 10, marginBottom: '1.5rem', boxSizing: 'border-box',
          background: '#111118', border: '1px solid rgba(255,255,255,0.08)', color: '#e2e8f0', fontSize: '0.875rem', outline: 'none',
        }} />

      <div style={{ background: '#111118', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: '#475569' }}>Loading requests…</div>
        ) : loadError ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: '#ef4444' }}>{loadError}</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: '#475569' }}>No requests {filter !== 'all' ? `marked "${filter}"` : ''} yet.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  {['Customer', 'Type', 'Files', 'Status', 'Received', ''].map(h => (
                    <th key={h} style={{ padding: '0.875rem 1.25rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(request => <RequestRow key={request.id} request={request} onUpdated={handleUpdated} />)}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: '#334155' }}>
        Click a request to see the details and images. Every request is saved here, even if its email did not arrive.
      </p>
    </AdminLayout>
  )
}
