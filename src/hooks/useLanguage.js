import { useContext } from 'react'
import { LanguageContext } from '../context/languageContextValue'

/**
 * Access current language ('en' | 'or'), switcher callbacks, and translation helper.
 */
export function useLanguage() {
  return useContext(LanguageContext)
}
