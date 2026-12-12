import { useState } from 'react'
import { CheckCircle2, MapPin, Sparkles, Trash2 } from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { Button } from '../ui/Button'

const ODISHA_DISTRICTS = [
  'Khordha',
  'Puri',
  'Cuttack',
  'Sambalpur',
  'Balasore',
  'Nayagarh',
  'Koraput',
  'Ganjam',
  'Mayurbhanj',
  'Keonjhar',
  'Sundargarh',
]

/**
 * Customer Dashboard My Addresses section displaying and editing the locally stored
 * Checkout delivery address without duplicating state formats.
 */
export function AccountAddressesSection({ draft, onUpdateDraft }) {
  const { t } = useLanguage()
  const [form, setForm] = useState(() => ({
    addressLine: draft.addressLine || '',
    landmark: draft.landmark || '',
    district: draft.district || 'Khordha',
    state: draft.state || 'Odisha',
    pinCode: draft.pinCode || '',
  }))
  const [errors, setErrors] = useState({})
  const [savedBanner, setSavedBanner] = useState(false)

  const hasSavedAddress = Boolean(draft.addressLine?.trim() && draft.pinCode?.trim())

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setSavedBanner(false)
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const handleSave = (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (form.addressLine.trim().length < 5) nextErrors.addressLine = 'val_address'
    if (form.state.trim().length < 2) nextErrors.state = 'val_state'
    if (!/^[1-9]\d{5}$/.test(form.pinCode.trim())) nextErrors.pinCode = 'val_pin'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onUpdateDraft({
      addressLine: form.addressLine.trim(),
      landmark: form.landmark.trim(),
      district: form.district,
      state: form.state.trim() || 'Odisha',
      pinCode: form.pinCode.trim(),
    })
    setSavedBanner(true)
  }

  const handleFillSample = () => {
    const sample = {
      addressLine: 'Plot 42, Saheed Nagar, Janpath Road',
      landmark: 'Near Maharshi College Park',
      district: 'Khordha',
      state: 'Odisha',
      pinCode: '751007',
    }
    setForm(sample)
    setErrors({})
    onUpdateDraft(sample)
    setSavedBanner(true)
  }

  const handleClearAddress = () => {
    const empty = {
      addressLine: '',
      landmark: '',
      district: 'Khordha',
      state: 'Odisha',
      pinCode: '',
    }
    setForm(empty)
    setErrors({})
    onUpdateDraft(empty)
    setSavedBanner(false)
  }

  return (
    <section data-account-section="addresses" className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-4xl text-on-surface">{t('acct_addr_title')}</h1>
          <p className="font-body text-base text-on-surface-variant">{t('acct_addr_sub')}</p>
        </div>

        <button
          type="button"
          onClick={handleFillSample}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container font-label text-label-sm transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{t('acct_addr_fill_demo')}</span>
        </button>
      </div>

      {/* Saved Address Preview Card */}
      <div className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg">
        {hasSavedAddress ? (
          <div
            data-saved-address-card
            className="flex flex-col sm:flex-row sm:items-start justify-between gap-4"
          >
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
                <MapPin className="w-3.5 h-3.5 text-primary" />
                {t('acct_addr_proto_badge')}
              </span>
              <p className="font-title font-bold text-lg text-on-surface pt-1">
                {draft.fullName?.trim() || t('acct_guest_name')}
              </p>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {draft.addressLine}
                {draft.landmark ? `, ${draft.landmark}` : ''}
                <br />
                {draft.district}, {draft.state || 'Odisha'} —{' '}
                <span className="tabular-nums font-semibold text-on-surface">{draft.pinCode}</span>
              </p>
              {draft.mobile ? (
                <p className="text-xs text-on-surface-variant tabular-nums">+91 {draft.mobile}</p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleClearAddress}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant text-secondary hover:bg-secondary-container/40 font-label text-label-sm self-start cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('acct_addr_clear_btn')}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="font-title font-semibold text-base text-on-surface">
              {t('acct_addr_none_title')}
            </p>
            <p className="text-sm text-on-surface-variant">{t('acct_addr_none_desc')}</p>
          </div>
        )}
      </div>

      {/* Edit Local Address Form */}
      <form
        onSubmit={handleSave}
        noValidate
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
          <h2 className="font-headline font-semibold text-2xl text-on-surface">
            {t('acct_addr_edit_heading')}
          </h2>
          {savedBanner ? (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary-container px-3 py-1 rounded-full"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t('acct_addr_saved_msg')}
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="acct-addr-line" className="font-label text-label-lg text-on-surface">
              {t('chk_address_line')}
            </label>
            <input
              id="acct-addr-line"
              type="text"
              value={form.addressLine}
              onChange={(e) => handleChange('addressLine', e.target.value)}
              placeholder={t('chk_address_line_ph')}
              className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                errors.addressLine ? 'border-secondary' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.addressLine ? (
              <span className="text-xs font-medium text-secondary">{t(errors.addressLine)}</span>
            ) : null}
          </div>

          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="acct-addr-landmark" className="font-label text-label-lg text-on-surface">
              {t('chk_landmark')}
            </label>
            <input
              id="acct-addr-landmark"
              type="text"
              value={form.landmark}
              onChange={(e) => handleChange('landmark', e.target.value)}
              placeholder={t('chk_landmark_ph')}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="acct-addr-district" className="font-label text-label-lg text-on-surface">
              {t('chk_district')}
            </label>
            <select
              id="acct-addr-district"
              value={form.district}
              onChange={(e) => handleChange('district', e.target.value)}
              className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              {ODISHA_DISTRICTS.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="acct-addr-state" className="font-label text-label-lg text-on-surface">
              {t('chk_state')}
            </label>
            <input
              id="acct-addr-state"
              type="text"
              value={form.state}
              onChange={(e) => handleChange('state', e.target.value)}
              className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface bg-surface-container-low focus:outline-none ${
                errors.state ? 'border-secondary' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.state ? (
              <span className="text-xs font-medium text-secondary">{t(errors.state)}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="acct-addr-pin" className="font-label text-label-lg text-on-surface">
              {t('chk_pin')}
            </label>
            <input
              id="acct-addr-pin"
              type="text"
              maxLength={6}
              value={form.pinCode}
              onChange={(e) => handleChange('pinCode', e.target.value)}
              placeholder={t('chk_pin_ph')}
              className={`rounded-lg border px-4 py-2.5 text-sm text-on-surface tabular-nums bg-surface-container-low focus:outline-none ${
                errors.pinCode ? 'border-secondary' : 'border-outline-variant focus:border-primary'
              }`}
            />
            {errors.pinCode ? (
              <span className="text-xs font-medium text-secondary">{t(errors.pinCode)}</span>
            ) : null}
          </div>
        </div>

        <div className="pt-2">
          <Button type="submit" variant="primary" size="md">
            {t('acct_addr_save_btn')}
          </Button>
        </div>
      </form>
    </section>
  )
}
