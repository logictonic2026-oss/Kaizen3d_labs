import React, { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../supabase'

// Being logged in is not enough: the account must be in admin_users.
// The database enforces this on every request (is_admin()); this check only
// shows a clear message instead of an empty admin panel.
function useAdminCheck(user) {
  const [state, setState] = useState({ userId: null, admin: null })
  useEffect(() => {
    if (!user) return
    let live = true
    supabase.rpc('is_admin').then(({ data, error }) => {
      // If the check itself is unavailable, show the panel: the database still decides what loads.
      if (live) setState({ userId: user.id, admin: error ? true : data === true })
    })
    return () => { live = false }
  }, [user])
  return user && state.userId === user.id ? state.admin : null
}

function Centered({ children }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '100vh', background: '#0a0a0f', flexDirection: 'column', gap: '1rem', padding: '1.5rem', textAlign: 'center',
    }}>
      {children}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

export default function ProtectedRoute({ children }) {
  const { user, loading, signOut } = useAuth()
  const admin = useAdminCheck(user)

  if (!loading && !user) return <Navigate to="/admin/login" replace />

  if (loading || admin === null) {
    return (
      <Centered>
        <div style={{
          width: 40, height: 40, border: '3px solid rgba(99,102,241,0.2)',
          borderTop: '3px solid #6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite',
        }} />
        <span style={{ color: '#64748b', fontSize: '0.875rem' }}>Verifying access…</span>
      </Centered>
    )
  }

  if (!admin) {
    return (
      <Centered>
        <h1 style={{ color: '#e2e8f0', fontSize: '1.25rem', margin: 0 }}>This account is not an admin</h1>
        <p style={{ color: '#94a3b8', fontSize: '0.9rem', margin: 0 }}>Sign in with the store's admin account.</p>
        <button type="button" onClick={signOut}
          style={{ marginTop: '0.5rem', padding: '0.6rem 1.25rem', borderRadius: 10, border: '1px solid rgba(99,102,241,0.4)', background: 'rgba(99,102,241,0.15)', color: '#c7d2fe', cursor: 'pointer', fontWeight: 600 }}>
          Sign out
        </button>
      </Centered>
    )
  }

  return children
}
