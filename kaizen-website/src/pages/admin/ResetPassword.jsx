import React, { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { getRecoveryUserId, subscribeToRecovery, supabase } from '../../supabase'
import { useAuth } from '../../context/AuthContext'

export default function ResetPassword() {
  const { user, loading: authLoading } = useAuth()
  const recoveryUserId = useSyncExternalStore(subscribeToRecovery, getRecoveryUserId)
  const recoveryReady = Boolean(user && user.id === recoveryUserId)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [updated, setUpdated] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!recoveryReady || saving || updated) return
    setError('')

    if (password.length < 8) {
      setError('Use at least 8 characters for the new password.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setSaving(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        const messages = {
          same_password: 'Choose a password different from your previous password.',
          weak_password: 'Choose a stronger password and try again.',
          session_not_found: 'Your recovery session expired. Request a new reset email.',
        }
        setError(messages[updateError.code] || 'Password could not be updated. Try again or request a new reset email.')
        return
      }
      setUpdated(true)
      setPassword('')
      setConfirmPassword('')
      localStorage.removeItem('_adm_att')
      localStorage.removeItem('_adm_lock')
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      if (signOutError) setError('Could not end the recovery session. Sign out before signing in again.')
    } catch {
      setError('Could not complete the request. Check your connection and try again.')
    } finally {
      setSaving(false)
    }
  }

  const content = updated ? (
    <div role="status" style={{ color: '#e2e8f0', textAlign: 'center' }}>
      <p>Your password was updated.</p>
      {error && <p>{error}</p>}
      {!saving && <Link to="/admin/login">Return to admin sign-in</Link>}
    </div>
  ) : authLoading ? (
    <p style={{ color: '#94a3b8', textAlign: 'center' }}>Verifying recovery link…</p>
  ) : !recoveryReady ? (
    <div role="alert" style={{ color: '#ef4444', textAlign: 'center', lineHeight: 1.6 }}>
      This recovery link is invalid or has expired. Request a new password reset email and use the newest link.
      <p><Link to="/admin/login">Return to admin sign-in</Link></p>
    </div>
  ) : (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <label htmlFor="new-password" style={labelStyle}>NEW PASSWORD</label>
        <input
          id="new-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          style={inputStyle}
        />
      </div>
      <div>
        <label htmlFor="confirm-password" style={labelStyle}>CONFIRM PASSWORD</label>
        <input
          id="confirm-password"
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Repeat new password"
          style={inputStyle}
        />
      </div>
      {error && <div role="alert" style={errorStyle}>{error}</div>}
      <button type="submit" disabled={saving || !password || !confirmPassword} style={{ ...buttonStyle, opacity: saving ? 0.6 : 1 }}>
        {saving ? 'Updating password…' : 'Set New Password'}
      </button>
    </form>
  )

  return (
    <div style={pageStyle}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={logoStyle}>K</div>
          <h1 style={{ fontSize: '1.375rem', color: '#e2e8f0', margin: 0 }}>Reset admin password</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Choose a new password for your account.</p>
        </div>
        <div style={cardStyle}>{content}</div>
      </div>
    </div>
  )
}

const pageStyle = {
  minHeight: '100vh', background: '#0a0a0f', display: 'flex', alignItems: 'center',
  justifyContent: 'center', padding: '1.5rem', fontFamily: "'Inter', system-ui, sans-serif",
}
const logoStyle = {
  width: 56, height: 56, borderRadius: 16, display: 'flex', alignItems: 'center',
  justifyContent: 'center', margin: '0 auto 1rem', color: '#fff', fontSize: '1.5rem',
  fontWeight: 900, background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
}
const cardStyle = {
  background: '#111118', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20,
  padding: '2rem', boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
}
const labelStyle = {
  display: 'block', marginBottom: '0.5rem', color: '#94a3b8', fontSize: '0.8rem',
  fontWeight: 600, letterSpacing: '0.05em',
}
const inputStyle = {
  width: '100%', padding: '0.75rem 1rem', boxSizing: 'border-box', borderRadius: 10,
  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
  color: '#e2e8f0', fontSize: '0.9rem', outline: 'none',
}
const buttonStyle = {
  width: '100%', padding: '0.875rem', borderRadius: 12, border: 0,
  background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: '#fff',
  fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer',
}
const errorStyle = {
  padding: '0.75rem 1rem', borderRadius: 10, background: 'rgba(239,68,68,0.08)',
  border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '0.8rem', lineHeight: 1.5,
}
