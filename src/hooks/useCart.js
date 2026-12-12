import { useContext } from 'react'
import { CartContext } from '../context/cartContextValue'

/**
 * Access shared cart items, total item count, subtotal, and cart mutation helpers.
 */
export function useCart() {
  return useContext(CartContext)
}
