const BADGE_VARIANTS = {
  primary: 'bg-primary-container text-on-primary-container',
  secondary: 'bg-secondary-container text-on-secondary-container',
  tertiary: 'bg-tertiary-container text-on-tertiary-container',
  neutral: 'bg-surface-container-low text-on-surface-variant border border-outline-variant',
  outline: 'bg-surface text-primary border border-primary',
}

/**
 * Pill badge / chip matching Stitch category and status tokens.
 */
export function Badge({ children, variant = 'primary', className = '' }) {
  const variantClass = BADGE_VARIANTS[variant] || BADGE_VARIANTS.primary
  return (
    <span
      className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${variantClass} ${className}`.trim()}
    >
      {children}
    </span>
  )
}
