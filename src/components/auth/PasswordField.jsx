import { useState } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { evaluatePasswordStrength } from '../../utils/authValidation'

/**
 * Accessible password field with show/hide toggle and optional strength indicator.
 */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  errorKey = '',
  placeholder = '••••••••',
  showStrength = false,
  autoComplete = 'current-password',
  required = true,
}) {
  const { t } = useLanguage()
  const [visible, setVisible] = useState(false)
  const strength = showStrength ? evaluatePasswordStrength(value) : null

  const barColors = [
    strength?.score >= 1 ? (strength.score === 1 ? 'bg-error' : strength.score === 2 ? 'bg-[#D5AD61]' : 'bg-primary') : 'bg-outline-variant/40',
    strength?.score >= 2 ? (strength.score === 2 ? 'bg-[#D5AD61]' : 'bg-primary') : 'bg-outline-variant/40',
    strength?.score >= 3 ? 'bg-primary' : 'bg-outline-variant/40',
  ]

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-label text-label-sm text-on-surface">
        {label} {required ? <span className="text-secondary">*</span> : null}
      </label>

      <div className="relative">
        <Lock
          className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required={required}
          autoComplete={autoComplete}
          value={value}
          aria-invalid={Boolean(errorKey)}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          className={`w-full min-h-[44px] pl-9 pr-11 py-2.5 rounded-xl border bg-surface text-sm text-on-surface focus:outline-none ${
            errorKey ? 'border-error' : 'border-outline-variant focus:border-primary'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? t('auth_hide_password') : t('auth_show_password')}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-low cursor-pointer"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {showStrength && value ? (
        <div className="space-y-1 pt-0.5">
          <div className="grid grid-cols-3 gap-1.5">
            {barColors.map((cls, idx) => (
              <span key={idx} className={`h-1.5 rounded-full transition-colors ${cls}`} />
            ))}
          </div>
          <p className="text-[11px] text-on-surface-variant flex items-center justify-between gap-2">
            <span>
              {t('auth_pw_strength_label')}:{' '}
              <strong className="text-on-surface">{t(strength.labelKey)}</strong>
            </span>
            <span>{t('auth_pw_hint')}</span>
          </p>
        </div>
      ) : null}

      {errorKey ? (
        <span role="alert" className="text-xs font-medium text-error">
          {t(errorKey)}
        </span>
      ) : null}
    </div>
  )
}
