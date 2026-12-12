import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Solid-surface slide-over drawer for responsive mobile and tablet navigation (no backdrop-blur).
 */
export function MobileNavDrawer({ isOpen, onClose, title, subtitle, children }) {
  const { t } = useLanguage()

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-on-surface/50 transition-opacity duration-surface-enter"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-xs h-full bg-surface border-l border-outline-variant flex flex-col overflow-y-auto shadow-[var(--shadow-tactile)]">
        <div className="px-gutter-md py-gutter-md border-b border-outline-variant flex items-center justify-between gap-gutter-sm bg-surface-container-low">
          <div className="flex flex-col gap-1">
            <img
              src="/images/udyamini-logo.png"
              alt={title}
              className="h-8 w-auto object-contain self-start"
            />
            {subtitle && (
              <span className="font-label text-label-sm text-secondary">{subtitle}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('nav_menu_close')}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-surface-container"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-gutter-md flex-1 flex flex-col gap-gutter-md">{children}</div>
      </aside>
    </div>
  )
}
