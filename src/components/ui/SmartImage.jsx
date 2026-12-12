import { useState } from 'react'

const DEFAULT_PHOTO_FALLBACK = '/images/traditional-pitha-platter.jpg'

/**
 * Resilient photorealistic image component using local optimized photographs
 * with graceful fallback to a verified local photo (never rendering broken icons).
 */
export function SmartImage({
  src,
  fallbackSrc = DEFAULT_PHOTO_FALLBACK,
  alt,
  className = '',
  loading = 'lazy',
  ...props
}) {
  const [errorState, setErrorState] = useState({ key: src, step: 0 })
  const activeStep = errorState.key === src ? errorState.step : 0

  let resolvedSrc = src || fallbackSrc || DEFAULT_PHOTO_FALLBACK
  if (activeStep === 1) {
    resolvedSrc = fallbackSrc || DEFAULT_PHOTO_FALLBACK
  } else if (activeStep === 2) {
    resolvedSrc = DEFAULT_PHOTO_FALLBACK
  }

  const handleError = () => {
    if (activeStep === 0 && fallbackSrc && resolvedSrc !== fallbackSrc) {
      setErrorState({ key: src, step: 1 })
      return
    }
    if (activeStep < 2 && resolvedSrc !== DEFAULT_PHOTO_FALLBACK) {
      setErrorState({ key: src, step: 2 })
      return
    }
    setErrorState({ key: src, step: 3 })
  }

  if (activeStep >= 3) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-surface-container-low flex items-center justify-center p-gutter-sm text-center font-label text-label-sm text-on-surface-variant ${className}`.trim()}
      >
        {alt}
      </div>
    )
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      onError={handleError}
      className={className}
      {...props}
    />
  )
}
