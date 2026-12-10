import React from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import './index.css'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { CartProvider } from './context/CartContext'
import { AuthProvider } from './context/AuthContext'
import CartDrawer from './components/CartDrawer'
import ScrollToTop from './components/ScrollToTop'
import { useSeo } from './seo/useSeo'

// Public Pages
import Home from './pages/Home'
import Shop from './pages/Shop'
import Collection from './pages/Collection'
import ProductDetails from './pages/ProductDetails'
import LayerHello from './pages/LayerHello'
import CartPage from './pages/CartPage'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'
import TrackOrder from './pages/TrackOrder'
import Invoice from './pages/Invoice'
import NotFound from './pages/NotFound'
import CustomBulk from './pages/CustomBulk'
import About from './pages/About'
import DesignEnquiry from './pages/DesignEnquiry'

// Legal Pages (required for Razorpay & Indian compliance)
import TermsAndConditions from './pages/TermsAndConditions'
import PrivacyPolicy from './pages/PrivacyPolicy'
import RefundPolicy from './pages/RefundPolicy'
import ShippingPolicy from './pages/ShippingPolicy'
import ContactUs from './pages/ContactUs'

// Admin Pages
import AdminLogin from './pages/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminProducts from './pages/admin/AdminProducts'
import AdminProductForm from './pages/admin/AdminProductForm'
import AdminOrders from './pages/admin/AdminOrders'
import AdminRequests from './pages/admin/AdminRequests'
import ResetPassword from './pages/admin/ResetPassword'
import ProtectedRoute from './components/admin/ProtectedRoute'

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
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/reset-password" element={<ResetPassword />} />
        <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/products" element={<ProtectedRoute><AdminProducts /></ProtectedRoute>} />
        <Route path="/admin/products/new" element={<ProtectedRoute><AdminProductForm /></ProtectedRoute>} />
        <Route path="/admin/products/:id" element={<ProtectedRoute><AdminProductForm /></ProtectedRoute>} />
        <Route path="/admin/orders" element={<ProtectedRoute><AdminOrders /></ProtectedRoute>} />
        <Route path="/admin/requests" element={<ProtectedRoute><AdminRequests /></ProtectedRoute>} />

        <Route path="*" element={<NotFound />} />
      </Routes>

      {/* Footer only on public pages */}
      {!plain && <Footer showCta={!quietFooter} />}
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AppShell />
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  )
}
