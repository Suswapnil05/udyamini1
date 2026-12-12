import { useContext } from 'react'
import { AuthContext } from '../context/authContextValue'

/**
 * Access server-verified user identity and `super_admin` authorization state.
 */
export function useAuth() {
  return useContext(AuthContext)
}
