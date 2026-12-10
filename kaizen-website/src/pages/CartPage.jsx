import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'

// The cart lives in the slide-out drawer; /cart opens it over the shop.
export default function CartPage() {
  const { setIsCartOpen } = useCart()
  useEffect(() => { setIsCartOpen(true) }, [setIsCartOpen])
  return <Navigate to="/shop" replace />
}
