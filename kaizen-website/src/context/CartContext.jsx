import React, { createContext, useContext, useState } from 'react'

const CartContext = createContext()

export function useCart() {
  return useContext(CartContext)
}

// Each cart line has a cartKey. For plain products it is the product id;
// personalised products (e.g. LayerHello) pass their own key so two cards
// with different names stay separate lines.
const keyOf = (item) => item.cartKey ?? item.id

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState([])
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [isTrackOrderOpen, setIsTrackOrderOpen] = useState(false)

  const addToCart = (product) => {
    const cartKey = keyOf(product)
    setCartItems(prev => {
      const existing = prev.find(item => item.cartKey === cartKey)
      if (existing) {
        return prev.map(item =>
          item.cartKey === cartKey ? { ...item, quantity: item.quantity + 1 } : item
        )
      }
      return [...prev, { ...product, cartKey, quantity: 1 }]
    })
    setIsCartOpen(true) // Auto-open cart when adding
  }

  const removeFromCart = (cartKey) => {
    setCartItems(prev => prev.filter(item => item.cartKey !== cartKey))
  }

  const updateQuantity = (cartKey, delta) => {
    setCartItems(prev => prev.map(item => {
      if (item.cartKey === cartKey) {
        const newQ = item.quantity + delta
        if (newQ < 1) return item // Handle removal elsewhere or prevent 0
        return { ...item, quantity: newQ }
      }
      return item
    }))
  }

  const clearCart = () => setCartItems([])

  const cartTotal = cartItems.reduce((total, item) => {
    return total + (Number(item.price) * item.quantity)
  }, 0)

  const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0)

  return (
    <CartContext.Provider value={{
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      cartTotal,
      cartCount,
      isCartOpen,
      setIsCartOpen,
      isCheckoutOpen,
      setIsCheckoutOpen,
      isTrackOrderOpen,
      setIsTrackOrderOpen
    }}>
      {children}
    </CartContext.Provider>
  )
}
