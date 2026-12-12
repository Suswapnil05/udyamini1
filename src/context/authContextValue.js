import { createContext } from 'react'

export const AuthContext = createContext({
  status: 'unconfigured',
  isLoading: false,
  isAuthenticated: false,
  isSuperAdmin: false,
  role: null,
  user: null,
  verifiedByServer: false,
  refreshAuth: async () => {},
})
