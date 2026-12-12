import { Link } from 'react-router-dom'

const VARIANT_CLASSES = {
  primary:
    'bg-primary text-on-primary hover:opacity-90 focus-visible:outline-primary border border-transparent',
  secondary:
    'bg-secondary text-on-secondary hover:opacity-90 focus-visible:outline-secondary border border-transparent',
  accent:
    'bg-mustard text-dark-charcoal hover:opacity-90 focus-visible:outline-tertiary border border-transparent',
  outline:
    'bg-surface text-primary border border-primary hover:bg-surface-container focus-visible:outline-primary',
  subtle:
    'bg-surface text-on-surface border border-outline-variant hover:bg-surface-container-low focus-visible:outline-primary',
  ghost:
    'bg-transparent text-on-surface hover:bg-surface-container-low border border-transparent focus-visible:outline-primary',
  icon:
    'bg-surface text-on-surface border border-outline-variant hover:bg-surface-container-low focus-visible:outline-primary rounded-full',
}

const SIZE_CLASSES = {
  sm: 'min-h-[36px] px-gutter-sm py-gutter-xs text-label-sm',
  md: 'min-h-[44px] px-gutter-lg py-gutter-sm text-label-lg',
  lg: 'min-h-[48px] px-gutter-xl py-gutter-sm text-label-lg',
  icon: 'w-10 h-10 p-0',
  'icon-sm': 'w-9 h-9 p-0',
}

/**
 * Reusable Stitch-aligned button supporting native buttons, React Router links, and icon actions.
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  href,
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center gap-gutter-xs font-label rounded transition-all duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'

  const resolvedSize =
    variant === 'icon' && size === 'md' ? SIZE_CLASSES.icon : SIZE_CLASSES[size] || SIZE_CLASSES.md
  const resolvedVariant = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
  const classes = `${baseClasses} ${resolvedVariant} ${resolvedSize} ${className}`.trim()

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    )
  }

  return (
    <button type={type} disabled={disabled} className={classes} {...props}>
      {children}
    </button>
  )
}
