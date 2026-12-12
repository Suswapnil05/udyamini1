import { createContext } from 'react'

export const WishlistContext = createContext({
  wishlistIds: [],
  wishlistCount: 0,
  isWishlisted: () => false,
  toggleWishlist: () => {},
  clearWishlist: () => {},
})
