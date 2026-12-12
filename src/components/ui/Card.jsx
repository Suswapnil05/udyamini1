const CARD_VARIANTS = {
  elevated: 'bg-white border border-outline-variant shadow-[var(--shadow-tactile)]',
  surface: 'bg-surface border border-outline-variant',
  tonal: 'bg-surface-container-low border border-outline-variant',
  tinted: 'bg-surface-container border border-outline-variant',
  featured: 'bg-primary text-on-primary border border-primary',
  interactive:
    'bg-surface border border-outline-variant hover:border-primary hover:shadow-[var(--shadow-tactile)] transition-all duration-state-change ease-state-change',
}

const PADDING_CLASSES = {
  none: 'p-0',
  sm: 'p-gutter-sm',
  md: 'p-gutter-md',
  lg: 'p-gutter-lg',
  xl: 'p-gutter-xl',
}

/**
 * Editorial tonal card container aligned with UDYAMINI elevation and border radius rules.
 */
export function Card({
  children,
  variant = 'surface',
  padding = 'lg',
  as: Component = 'div',
  className = '',
  ...props
}) {
  const variantClass = CARD_VARIANTS[variant] || CARD_VARIANTS.surface
  const paddingClass = PADDING_CLASSES[padding] || PADDING_CLASSES.lg

  return (
    <Component className={`rounded-lg ${variantClass} ${paddingClass} ${className}`.trim()} {...props}>
      {children}
    </Component>
  )
}

export function CardHeader({ children, className = '' }) {
  return <div className={`flex flex-col gap-gutter-xs ${className}`.trim()}>{children}</div>
}

export function CardContent({ children, className = '' }) {
  return <div className={`flex flex-col gap-gutter-sm ${className}`.trim()}>{children}</div>
}

export function CardFooter({ children, className = '' }) {
  return (
    <div
      className={`flex items-center justify-between gap-gutter-sm pt-gutter-md border-t border-outline-variant ${className}`.trim()}
    >
      {children}
    </div>
  )
}
