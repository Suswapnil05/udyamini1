import { Search } from 'lucide-react'

const INPUT_BASE =
  'w-full rounded border border-outline-variant bg-surface px-gutter-md py-gutter-sm text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change'

/**
 * Wrapper providing label, optional hint, and accessible error display for form controls.
 */
export function FormField({ id, label, hint, error, required = false, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-gutter-xs ${className}`.trim()}>
      {label && (
        <label htmlFor={id} className="font-label text-label-lg text-on-surface">
          {label}
          {required && <span className="text-error ml-gutter-xs">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="font-label text-label-sm text-error">
          {error}
        </p>
      ) : (
        hint && <p className="font-label text-label-sm text-on-surface-variant">{hint}</p>
      )}
    </div>
  )
}

export function Input({ className = '', ...props }) {
  return <input className={`${INPUT_BASE} min-h-[44px] ${className}`.trim()} {...props} />
}

export function Textarea({ rows = 4, className = '', ...props }) {
  return <textarea rows={rows} className={`${INPUT_BASE} ${className}`.trim()} {...props} />
}

export function Select({ children, className = '', ...props }) {
  return (
    <select className={`${INPUT_BASE} min-h-[44px] ${className}`.trim()} {...props}>
      {children}
    </select>
  )
}

/**
 * Pill search bar matching Stitch `searchbar-standard`.
 */
export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  submitAriaLabel = 'Submit search',
  className = '',
}) {
  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit?.(event)
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={`flex items-center rounded-full border border-outline-variant bg-surface-container-low px-gutter-sm py-gutter-xs focus-within:border-primary transition-colors duration-state-change ${className}`.trim()}
    >
      <input
        type="search"
        value={value}
        onChange={onChange}
        aria-label={ariaLabel}
        placeholder={placeholder}
        className="w-full bg-transparent border-none px-gutter-xs py-0 text-label-lg text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
      />
      <button
        type="submit"
        aria-label={submitAriaLabel}
        className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary hover:opacity-90 shrink-0 transition-opacity duration-state-change"
      >
        <Search className="w-4 h-4" aria-hidden="true" />
      </button>
    </form>
  )
}
