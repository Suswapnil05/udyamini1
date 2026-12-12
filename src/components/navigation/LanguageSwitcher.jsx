import { useLanguage } from '../../hooks/useLanguage'

/**
 * Bilingual English / ଓଡ଼ିଆ segmented pill toggle matching Stitch header navigation.
 */
export function LanguageSwitcher({ className = '' }) {
  const { language, setLanguage } = useLanguage()

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center rounded-full border border-outline-variant bg-surface-container-low p-gutter-xs ${className}`.trim()}
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-state-change ${
          language === 'en'
            ? 'bg-primary text-on-primary'
            : 'text-on-surface hover:bg-surface-container'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('or')}
        aria-pressed={language === 'or'}
        lang="or"
        className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-state-change ${
          language === 'or'
            ? 'bg-primary text-on-primary'
            : 'text-on-surface hover:bg-surface-container'
        }`}
      >
        ଓଡ଼ିଆ
      </button>
    </div>
  )
}
