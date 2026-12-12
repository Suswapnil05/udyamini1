import { useContext } from 'react'
import { CheckoutContext } from '../context/checkoutContextValue'

/**
 * Access shared checkout form state, validation state, and demo order receipt.
 */
export function useCheckout() {
  const ctx = useContext(CheckoutContext)
  if (!ctx) {
    throw new Error('useCheckout must be used within a CheckoutProvider')
  }
  return ctx
}
