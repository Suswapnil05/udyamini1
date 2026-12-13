import { ImageOff } from 'lucide-react'
import { useState } from 'react'

/**
 * Resilient image component with loading skeleton, error fallback, and neutral placeholder
 * when no valid product image exists (never silently substituting a different product's photo).
 */
export function SmartImage({
  src,
  fallbackSrc = '',
  alt,
  className = '',
  loading = 'lazy',
  ...props
}) {
  const cleanSrc = typeof src === 'string' ? src.trim() : ''
  const cleanFallback = typeof fallbackSrc === 'string' ? fallbackSrc.trim() : ''
  const stateKey = `${cleanSrc}::${cleanFallback}`

  const [state, setState] = useState({ key: stateKey, step: 0, loaded: false })
  const activeStep = state.key === stateKey ? state.step : 0
  const isLoaded = state.key === stateKey ? state.loaded : false

  let resolvedSrc = cleanSrc || cleanFallback
  if (activeStep === 1) {
    resolvedSrc = cleanFallback
  } else if (activeStep >= 2) {
    resolvedSrc = ''
  }

  const handleLoad = () => {
    setState({ key: stateKey, step: activeStep, loaded: true })
  }

  const handleError = () => {
    if (activeStep === 0 && cleanFallback && resolvedSrc !== cleanFallback) {
      setState({ key: stateKey, step: 1, loaded: false })
      return
    }
    setState({ key: stateKey, step: 2, loaded: false })
  }

  if (!resolvedSrc || activeStep >= 2) {
    return (
      <div
        role="img"
        aria-label={alt || 'Product image unavailable'}
        data-neutral-image-placeholder
        className={`bg-surface-container-low flex flex-col items-center justify-center gap-1.5 p-gutter-sm text-center font-label text-label-sm text-on-surface-variant ${className}`.trim()}
      >
        <ImageOff className="w-5 h-5 text-outline shrink-0" aria-hidden="true" />
        <span className="line-clamp-2 text-[11px]">{alt || 'Image pending'}</span>
      </div>
    )
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      onLoad={handleLoad}
      onError={handleError}
      className={`${!isLoaded ? 'bg-surface-container-low' : ''} ${className}`.trim()}
      {...props}
    />
  )
}
