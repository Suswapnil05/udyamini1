import { Lock, ShieldCheck } from 'lucide-react'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Bank & Payout settings preview strictly locked in prototype mode.
 * Never accepts, stores, or exposes real bank account numbers or IFSC credentials in localStorage.
 */
export function SellerBankPlaceholderSection() {
  const { t } = useLanguage()

  const lockedFields = [
    { id: 'ss-bank-holder', label: t('ss_bank_holder'), placeholder: t('ss_bank_locked_ph') },
    { id: 'ss-bank-name', label: t('ss_bank_name'), placeholder: t('ss_bank_locked_ph') },
    { id: 'ss-bank-acct', label: t('ss_bank_acct'), placeholder: '•••• •••• ••••' },
    { id: 'ss-bank-acct-confirm', label: t('ss_bank_acct_confirm'), placeholder: '•••• •••• ••••' },
    { id: 'ss-bank-ifsc', label: t('ss_bank_ifsc'), placeholder: '••••0000000' },
    { id: 'ss-bank-type', label: t('ss_bank_type'), placeholder: t('ss_bank_type_ph') },
    { id: 'ss-bank-upi', label: t('ss_bank_upi'), placeholder: t('ss_bank_locked_ph') },
  ]

  return (
    <section
      data-ss-bank-section
      className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-3">
        <div className="space-y-0.5">
          <h2 className="font-headline font-semibold text-xl text-on-surface flex items-center gap-2">
            <Lock className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t('ss_sec_bank_title')}</span>
          </h2>
          <p className="text-xs text-on-surface-variant">{t('ss_sec_bank_sub')}</p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard text-xs font-semibold shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-tertiary" aria-hidden="true" />
          <span>{t('ss_bank_coming_soon_badge')}</span>
        </span>
      </div>

      <div
        role="note"
        data-ss-bank-security-notice
        className="rounded-xl border border-mustard/70 bg-tertiary-container/45 px-4 py-3 text-xs sm:text-sm text-on-tertiary-container leading-relaxed"
      >
        {t('ss_bank_security_notice')}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md opacity-75">
        {lockedFields.map((field) => (
          <div key={field.id} className="flex flex-col gap-1.5">
            <label htmlFor={field.id} className="text-xs font-semibold text-on-surface-variant">
              {field.label}
            </label>
            <input
              id={field.id}
              type="text"
              value=""
              placeholder={field.placeholder}
              disabled
              readOnly
              className="min-h-[40px] px-3 rounded-lg border border-outline-variant bg-surface-container-low text-sm text-on-surface-variant cursor-not-allowed"
            />
          </div>
        ))}
      </div>
    </section>
  )
}
