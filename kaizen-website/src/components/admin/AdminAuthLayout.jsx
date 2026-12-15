import React from 'react'
import { Outlet } from 'react-router-dom'
import { AuthProvider } from '../../context/AuthContext'

// Admin sign-in state lives only under /admin, so shoppers never download the Supabase
// login code. It stays mounted while moving between admin pages.
export default function AdminAuthLayout() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  )
}
