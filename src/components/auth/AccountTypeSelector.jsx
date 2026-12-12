import { ShoppingBag, Store } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Dual account-type selector switching cleanly between Customer and SHG Seller
 * while preserving shared form fields across tabs.
 */
export function AccountTypeSelector({ value = 'customer', onChange }) {
  const { t } = useLanguage()

  const options = [
    {
      id: 'customer',
      title: t('auth_type_customer'),
      desc: t('auth_type_customer_desc'),
      icon: ShoppingBag,
      activeStyle: 'border-primary bg-primary-container/35 ring-2 ring-primary/20',
      iconActive: 'bg-primary text-on-primary',
    },
    {
      id: 'seller',
      title: t('auth_type_seller'),
      desc: t('auth_type_seller_desc'),
      icon: Store,
      activeStyle: 'border-[#8E4D30] bg-secondary-container/45 ring-2 ring-[#8E4D30]/20',
      iconActive: 'bg-[#8E4D30] text-white',
    },
  ]

  return (
    <div className="space-y-2">
      <p className="font-label text-label-sm uppercase tracking-wide text-on-surface-variant">
        {t('auth_select_account_type')}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label={t('auth_select_account_type')}>
        {options.map((opt) => {
          const Icon = opt.icon
          const isSelected = value === opt.id
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              data-auth-account-type={opt.id}
              onClick={() => onChange?.(opt.id)}
              className={`text-left rounded-2xl border p-3.5 flex items-start gap-3 transition-all cursor-pointer ${
                isSelected
                  ? opt.activeStyle
                  : 'border-outline-variant bg-surface hover:bg-surface-container-low'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 transition-colors ${
                  isSelected
                    ? opt.iconActive
                    : 'bg-surface-container-low text-on-surface-variant'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 space-y-0.5">
                <span className="block font-title text-sm font-semibold text-on-surface">
                  {opt.title}
                </span>
                <span className="block text-xs text-on-surface-variant leading-snug">
                  {opt.desc}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
