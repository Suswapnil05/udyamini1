import { useState } from 'react'
import { CheckCircle2, Globe2, User } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { normalizeIndianMobile } from '../../utils/checkoutValidation'
import { Button } from '../ui/Button'

/**
 * Customer Dashboard Profile Settings section for local contact editing and English/Odia preference.
 * Does not perform real authentication or claim logged-in status.
 */
export function AccountProfileSection({ draft, onUpdateDraft }) {
  const { language, setLanguage, t } = useLanguage()
  const [form, setForm] = useState(() => ({
    fullName: draft.fullName || '',
    mobile: draft.mobile || '',
    email: draft.email || '',
  }))
  const [errors, setErrors] = useState({})
  const [savedBanner, setSavedBanner] = useState(false)

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setSavedBanner(false)
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = {}
    const cleanName = form.fullName.trim()
    const cleanMobile = normalizeIndianMobile(form.mobile)
    const cleanEmail = form.email.trim()

    if (cleanName.length < 2) nextErrors.fullName = 'val_full_name'
    if (cleanMobile && !/^[6-9]\d{9}$/.test(cleanMobile)) nextErrors.mobile = 'val_mobile'
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) nextErrors.email = 'val_email'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onUpdateDraft({
      fullName: cleanName,
      mobile: cleanMobile,
      email: cleanEmail,
    })
    setSavedBanner(true)
  }

  return (
    <section data-account-section="profile" className="flex flex-col gap-gutter-lg">
      <div className="space-y-1">
        <h1 className="font-display font-bold text-4xl text-on-surface">{t('acct_profile_title')}</h1>
        <p className="font-body text-base text-on-surface-variant">{t('acct_profile_sub')}</p>
      </div>

      {/* Editable Local Profile Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
          <h2 className="font-headline font-semibold text-2xl text-on-surface flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            {t('acct_profile_form_title')}
          </h2>

          {savedBanner ? (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary-container px-3 py-1 rounded-full"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t('acct_profile_saved_msg')}
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="acct-prof-name" className="font-label text-label-lg text-on-surface">
              {t('chk_full_name')}
            </label>
            <input
              id="acct-prof-name"
              type="text"
              value={form.fullName}
              onChange={(e) => handleChange('fullName', e.target.value)}
              placeholder={t('chk_full_name_ph')}
              className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                errors.fullName ? 'border-secondary' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.fullName ? (
              <span className="text-xs font-medium text-secondary">{t(errors.fullName)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="acct-prof-mobile" className="font-label text-label-lg text-on-surface">
              {t('chk_mobile')}
            </label>
            <input
              id="acct-prof-mobile"
              type="tel"
              value={form.mobile}
              onChange={(e) => handleChange('mobile', e.target.value)}
              placeholder={t('chk_mobile_ph')}
              className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface tabular-nums bg-surface-container-low focus:outline-none ${
                errors.mobile ? 'border-secondary' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.mobile ? (
              <span className="text-xs font-medium text-secondary">{t(errors.mobile)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="acct-prof-email" className="font-label text-label-lg text-on-surface">
              {t('chk_email')}
            </label>
            <input
              id="acct-prof-email"
              type="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder={t('chk_email_ph')}
              className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                errors.email ? 'border-secondary' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.email ? (
              <span className="text-xs font-medium text-secondary">{t(errors.email)}</span>
            ) : null}
          </div>
        </div>

        <div className="pt-2">
          <Button type="submit" variant="primary" size="md">
            {t('acct_profile_save_btn')}
          </Button>
        </div>
      </form>

      {/* Preferences Card: Language Switcher */}
      <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-4">
        <h2 className="font-headline font-semibold text-2xl text-on-surface flex items-center gap-2 border-b border-outline-variant pb-3">
          <Globe2 className="w-5 h-5 text-primary" />
          {t('acct_prefs_title')}
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-title font-semibold text-base text-on-surface">
              {t('acct_prefs_lang_label')}
            </p>
            <p className="text-sm text-on-surface-variant">{t('acct_prefs_lang_desc')}</p>
          </div>

          <div
            role="group"
            aria-label={t('acct_prefs_lang_label')}
            className="inline-flex items-center rounded-full border border-outline-variant bg-surface-container-low p-1 shrink-0 self-start sm:self-center"
          >
            <button
              type="button"
              data-pref-lang="en"
              onClick={() => setLanguage('en')}
              aria-pressed={language === 'en'}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                language === 'en'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:bg-surface-container'
              }`}
            >
              English (EN)
            </button>
            <button
              type="button"
              data-pref-lang="or"
              lang="or"
              onClick={() => setLanguage('or')}
              aria-pressed={language === 'or'}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                language === 'or'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:bg-surface-container'
              }`}
            >
              ଓଡ଼ିଆ
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
