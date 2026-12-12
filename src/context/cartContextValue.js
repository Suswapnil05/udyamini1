import { createContext } from 'react'

export const CartContext = createContext({
  items: [],
  cartCount: 0,
  subtotal: 0,
  lastAddedItem: null,
  addToCart: () => {},
  removeFromCart: () => {},
  updateQuantity: () => {},
  clearCart: () => {},
})
