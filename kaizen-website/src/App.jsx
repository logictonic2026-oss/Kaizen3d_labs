import React, { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import './index.css'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { CartProvider } from './context/CartContext'
import CartDrawer from './components/CartDrawer'
import ScrollToTop from './components/ScrollToTop'
import { useSeo } from './seo/useSeo'

// Public Pages (Home loads with the app; every other page downloads only when opened)
import Home from './pages/Home'
const Shop = lazy(() => import('./pages/Shop'))
const Collection = lazy(() => import('./pages/Collection'))
const ProductDetails = lazy(() => import('./pages/ProductDetails'))
const LayerHello = lazy(() => import('./pages/LayerHello'))
const CartPage = lazy(() => import('./pages/CartPage'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'))
const TrackOrder = lazy(() => import('./pages/TrackOrder'))
const Invoice = lazy(() => import('./pages/Invoice'))
const NotFound = lazy(() => import('./pages/NotFound'))
const CustomBulk = lazy(() => import('./pages/CustomBulk'))
const About = lazy(() => import('./pages/About'))
const DesignEnquiry = lazy(() => import('./pages/DesignEnquiry'))

// Legal Pages (required for Razorpay & Indian compliance)
const TermsAndConditions = lazy(() => import('./pages/TermsAndConditions'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const RefundPolicy = lazy(() => import('./pages/RefundPolicy'))
const ShippingPolicy = lazy(() => import('./pages/ShippingPolicy'))
const ContactUs = lazy(() => import('./pages/ContactUs'))

// Admin Pages
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'))
const AdminProductForm = lazy(() => import('./pages/admin/AdminProductForm'))
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'))
const AdminRequests = lazy(() => import('./pages/admin/AdminRequests'))
const ResetPassword = lazy(() => import('./pages/admin/ResetPassword'))
const AdminAuthLayout = lazy(() => import('./components/admin/AdminAuthLayout'))
const ProtectedRoute = lazy(() => import('./components/admin/ProtectedRoute'))

// ── App Shell — conditionally shows public layout vs admin layout ─────────────
function AppShell() {
  const location = useLocation()
  useSeo(location.pathname)
  const isAdmin  = location.pathname.startsWith('/admin')
  // Admin pages and the printable invoice have no public navbar/footer
  const plain    = isAdmin || location.pathname === '/invoice'
  // No "Start your project" sales section while a customer is paying
  const quietFooter = ['/checkout', '/order-confirmation'].includes(location.pathname)

  return (
    <>
      {/* Grid background only on public pages */}
      {!plain && <div className="bg-grid" aria-hidden="true" />}

      {/* Public layout overlays */}
      {!plain && (
        <>
          <CartDrawer />
          <Navbar />
        </>
      )}

      <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
      <Routes>
        {/* ── Public Routes ── */}
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/collections/all" element={<Navigate to="/shop" replace />} />
        <Route path="/collections/:slug" element={<Collection />} />
        <Route path="/products/layer-hello" element={<LayerHello />} />
        <Route path="/products/:slug" element={<ProductDetails />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-confirmation" element={<OrderConfirmation />} />
        <Route path="/track-order" element={<TrackOrder />} />
        <Route path="/invoice" element={<Invoice />} />
        <Route path="/custom-bulk" element={<CustomBulk />} />
        <Route path="/about" element={<About />} />
        <Route path="/design-enquiry" element={<DesignEnquiry />} />

        {/* ── Legal Pages (Razorpay & Indian compliance) ── */}
        <Route path="/terms" element={<TermsAndConditions />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/refund" element={<RefundPolicy />} />
        <Route path="/shipping" element={<ShippingPolicy />} />
        <Route path="/contact" element={<ContactUs />} />

        {/* ── Admin Routes (no public Navbar/Footer) ── */}
        <Route element={<AdminAuthLayout />}>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/reset-password" element={<ResetPassword />} />
          <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/products" element={<ProtectedRoute><AdminProducts /></ProtectedRoute>} />
          <Route path="/admin/products/new" element={<ProtectedRoute><AdminProductForm /></ProtectedRoute>} />
          <Route path="/admin/products/:id" element={<ProtectedRoute><AdminProductForm /></ProtectedRoute>} />
          <Route path="/admin/orders" element={<ProtectedRoute><AdminOrders /></ProtectedRoute>} />
          <Route path="/admin/requests" element={<ProtectedRoute><AdminRequests /></ProtectedRoute>} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>

      {/* Footer only on public pages */}
      {!plain && <Footer showCta={!quietFooter} />}
    </>
  )
}

// Once the first page is up and the phone is idle, fetch the most visited pages so opening them is instant.
function usePrefetchPages() {
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500))
    const id = idle(() => {
      import('./pages/LayerHello')
      import('./pages/Shop')
      import('./pages/Collection')
    })
    return () => (window.cancelIdleCallback ?? clearTimeout)(id)
  }, [])
}

export default function App() {
  usePrefetchPages()
  return (
    <CartProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppShell />
      </BrowserRouter>
    </CartProvider>
  )
}
