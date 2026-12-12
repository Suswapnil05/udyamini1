import { Moon, Sun } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { useTheme } from '../../hooks/useTheme'

/**
 * Compact Light / Dark mode segmented toggle placed beside Login / Sign Up controls.
 */
export function ThemeSwitcher({ className = '', showLabels = false }) {
  const { isDark, setTheme, toggleTheme } = useTheme()
  const { t } = useLanguage()

  if (!showLabels) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        data-theme-toggle
        aria-pressed={isDark}
        aria-label={isDark ? t('theme_switch_to_light') : t('theme_switch_to_dark')}
        title={isDark ? t('theme_switch_to_light') : t('theme_switch_to_dark')}
        className={`inline-flex items-center justify-center gap-1.5 h-9 sm:h-10 px-2.5 sm:px-3 rounded-lg border border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors duration-state-change cursor-pointer ${className}`.trim()}
      >
        {isDark ? (
          <Sun className="w-4 h-4 text-tertiary shrink-0" aria-hidden="true" />
        ) : (
          <Moon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
        )}
        <span className="hidden xl:inline font-label text-label-sm">
          {isDark ? t('theme_light') : t('theme_dark')}
        </span>
      </button>
    )
  }

  return (
    <div
      role="group"
      aria-label={t('theme_aria_label')}
      className={`inline-flex items-center rounded-full border border-outline-variant bg-surface-container-low p-1 ${className}`.trim()}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={!isDark}
        data-theme-option="light"
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
          !isDark
            ? 'bg-primary text-on-primary'
            : 'text-on-surface-variant hover:text-on-surface'
        }`}
      >
        <Sun className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{t('theme_light')}</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={isDark}
        data-theme-option="dark"
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
          isDark
            ? 'bg-primary text-on-primary'
            : 'text-on-surface-variant hover:text-on-surface'
        }`}
      >
        <Moon className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{t('theme_dark')}</span>
      </button>
    </div>
  )
}
