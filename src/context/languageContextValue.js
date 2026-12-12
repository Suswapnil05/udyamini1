import { createContext } from 'react'

export const LanguageContext = createContext({
  language: 'en',
  isOdia: false,
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key) => key,
})
