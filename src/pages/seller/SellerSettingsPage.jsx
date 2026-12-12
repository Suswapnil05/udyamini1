import { useCallback, useMemo, useState } from 'react'
import { AlertCircle, Building2, CheckCircle2, Info, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SellerAccountPreferencesSection } from '../../components/seller/settings/SellerAccountPreferencesSection'
import { SellerBankPlaceholderSection } from '../../components/seller/settings/SellerBankPlaceholderSection'
import { SellerBusinessInfoSection } from '../../components/seller/settings/SellerBusinessInfoSection'
import { SellerContactAddressSection } from '../../components/seller/settings/SellerContactAddressSection'
import { SellerProfileAvatarCard } from '../../components/seller/settings/SellerProfileAvatarCard'
import {
  ACTIVE_APP_SESSION_KEY,
  readResolvedSellerApplications,
  readSellerPreferencesForApp,
  resolveActiveSellerAppId,
  saveProfileOverrideForApp,
  saveSellerPreferencesForApp,
} from '../../data/sellerSettingsData'
import { useLanguage } from '../../hooks/useLanguage'
import {
  validateSellerProfileImage,
  validateSellerSettingsForm,
} from '../../utils/sellerSettingsValidation'

function buildFormFromApp(app) {
  if (!app) {
    return {
      shgName: '',
      shgNameOr: '',
      descriptionEn: '',
      descriptionOr: '',
      establishedYear: '',
      memberCount: '',
      categories: [],
      businessEmail: '',
      businessMobile: '',
      contactName: '',
      mobile: '',
      email: '',
      state: 'Odisha',
      district: 'Khordha',
      block: '',
      villageTown: '',
      fullAddress: '',
      pinCode: '',
      profileImage: null,
    }
  }
  return {
    shgName: app.shgName || '',
    shgNameOr: app.shgNameOr || '',
    descriptionEn: app.descriptionEn || '',
    descriptionOr: app.descriptionOr || '',
    establishedYear: app.establishedYear || '',
    memberCount: app.memberCount || '',
    categories: Array.isArray(app.categories) ? app.categories : [],
    businessEmail: app.businessEmail || '',
    businessMobile: app.businessMobile || '',
    contactName: app.contactName || '',
    mobile: app.mobile || '',
    email: app.email || '',
    state: app.state || 'Odisha',
    district: app.district || 'Khordha',
    block: app.block || '',
    villageTown: app.villageTown || '',
    fullAddress: app.fullAddress || '',
    pinCode: app.pinCode || '',
    profileImage: app.profileImage || null,
  }
}

/**
 * Seller Profile & Business Settings page (/seller/settings) storing updates safely
 * as per-SHG overrides without overwriting original onboarding submissions.
 */
export function SellerSettingsPage() {
  const { t } = useLanguage()
  const [applications, setApplications] = useState(() => readResolvedSellerApplications())
  const [selectedAppId, setSelectedAppId] = useState(() => resolveActiveSellerAppId(applications))

  const activeApp = useMemo(() => {
    if (applications.length === 0) return null
    return applications.find((item) => item.applicationId === selectedAppId) || applications[0]
  }, [applications, selectedAppId])

  const activeAppId = activeApp?.applicationId || ''

  const [form, setForm] = useState(() => buildFormFromApp(activeApp))
  const [preferences, setPreferences] = useState(() => readSellerPreferencesForApp(activeAppId))
  const [isEditing, setIsEditing] = useState(false)
  const [errors, setErrors] = useState({})
  const [imageError, setImageError] = useState('')
  const [feedback, setFeedback] = useState(null)

  const syncFromStorage = useCallback((targetAppId) => {
    const resolvedList = readResolvedSellerApplications()
    setApplications(resolvedList)
    const nextActive =
      resolvedList.find((item) => item.applicationId === targetAppId) || resolvedList[0] || null
    setForm(buildFormFromApp(nextActive))
    setPreferences(readSellerPreferencesForApp(nextActive?.applicationId || ''))
  }, [])

  const handleSelectApp = (nextAppId) => {
    setSelectedAppId(nextAppId)
    try {
      window.sessionStorage.setItem(ACTIVE_APP_SESSION_KEY, nextAppId)
      window.dispatchEvent(new Event('udyamini-seller-profile-updated'))
    } catch {
      // Ignore storage errors
    }
    syncFromStorage(nextAppId)
    setIsEditing(false)
    setErrors({})
    setImageError('')
    setFeedback(null)
  }

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleToggleCategory = (catValue) => {
    setForm((prev) => {
      const exists = prev.categories.includes(catValue)
      const nextCats = exists
        ? prev.categories.filter((c) => c !== catValue)
        : [...prev.categories, catValue]
      return { ...prev, categories: nextCats }
    })
    setErrors((prev) => {
      if (!prev.categories) return prev
      const next = { ...prev }
      delete next.categories
      return next
    })
  }

  const handlePrefChange = (prefKey, val) => {
    setPreferences((prev) => ({ ...prev, [prefKey]: val }))
  }

  const handleSelectImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const check = validateSellerProfileImage(file)
    if (!check.valid) {
      setImageError(check.errorKey)
      event.target.value = ''
      return
    }
    setImageError('')
    const previewUrl = URL.createObjectURL(file)
    setForm((prev) => ({
      ...prev,
      profileImage: {
        name: file.name,
        previewUrl,
        isLocalObjectUrl: true,
      },
    }))
    event.target.value = ''
  }

  const handleRemoveImage = () => {
    if (form.profileImage?.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(form.profileImage.previewUrl)
    }
    setForm((prev) => ({ ...prev, profileImage: null }))
    setImageError('')
  }

  const handleResetUnsaved = () => {
    syncFromStorage(activeAppId)
    setErrors({})
    setImageError('')
    setFeedback({ type: 'info', message: t('ss_msg_reset_unsaved') })
  }

  const handleCancelEdit = () => {
    syncFromStorage(activeAppId)
    setIsEditing(false)
    setErrors({})
    setImageError('')
    setFeedback(null)
  }

  const handleSave = () => {
    if (!activeAppId) return
    const validationErrors = validateSellerSettingsForm(form)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      setFeedback({ type: 'error', message: t('ss_err_validation_banner') })
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    const saved = saveProfileOverrideForApp(activeAppId, form)
    saveSellerPreferencesForApp(activeAppId, preferences)
    if (!saved) {
      setFeedback({ type: 'error', message: t('ss_err_save_failed') })
      return
    }

    syncFromStorage(activeAppId)
    setIsEditing(false)
    setFeedback({ type: 'success', message: t('ss_msg_saved_ok') })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!activeApp) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <section className="space-y-1 pb-gutter-md border-b border-outline-variant">
          <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            {t('ss_page_title')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('ss_page_subtitle')}</p>
        </section>

        <section
          data-ss-empty-no-app
          className="bg-surface border border-dashed border-outline rounded-2xl p-section text-center flex flex-col items-center gap-3"
        >
          <span className="w-14 h-14 rounded-2xl bg-primary-container text-primary inline-flex items-center justify-center">
            <Building2 className="w-7 h-7" aria-hidden="true" />
          </span>
          <h2 className="font-headline font-bold text-2xl text-on-surface">{t('so_no_app_title')}</h2>
          <p className="text-sm text-on-surface-variant max-w-lg leading-relaxed">
            {t('ss_empty_no_app_desc')}
          </p>
          <Link
            to="/seller/onboarding"
            className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-label text-label-md"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{t('so_no_app_cta')}</span>
          </Link>
        </section>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <section className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            {t('ss_page_title')}
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant">{t('ss_page_subtitle')}</p>
        </div>

        {applications.length > 1 ? (
          <div className="flex items-center gap-2 bg-surface border border-outline-variant rounded-xl px-3 py-2">
            <label htmlFor="ss-shg-switcher" className="text-xs font-semibold text-on-surface-variant">
              {t('so_switch_shg_label')}
            </label>
            <select
              id="ss-shg-switcher"
              value={activeAppId}
              onChange={(e) => handleSelectApp(e.target.value)}
              data-ss-shg-switcher
              className="min-h-[34px] px-2.5 rounded-lg border border-outline bg-surface text-xs font-semibold text-on-surface focus:border-primary focus:outline-none"
            >
              {applications.map((app) => (
                <option key={app.applicationId} value={app.applicationId}>
                  {app.shgName} ({app.applicationId})
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </section>

      {/* Prototype Override Notice */}
      <div
        role="note"
        className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
      >
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t('ss_proto_override_notice')}</span>
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          data-ss-feedback-banner
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-error bg-secondary-container/60 text-on-secondary-container'
              : 'border-primary/30 bg-primary-container text-on-primary-container'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-error shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            {t('so_dismiss')}
          </button>
        </div>
      ) : null}

      <SellerProfileAvatarCard
        activeApp={activeApp}
        form={form}
        isEditing={isEditing}
        onStartEdit={() => {
          setIsEditing(true)
          setFeedback(null)
        }}
        onCancelEdit={handleCancelEdit}
        onResetUnsaved={handleResetUnsaved}
        onSave={handleSave}
        onSelectImage={handleSelectImage}
        onRemoveImage={handleRemoveImage}
        imageError={imageError}
      />

      <SellerBusinessInfoSection
        form={form}
        errors={errors}
        isEditing={isEditing}
        onFieldChange={handleFieldChange}
        onToggleCategory={handleToggleCategory}
      />

      <SellerContactAddressSection
        form={form}
        errors={errors}
        isEditing={isEditing}
        onFieldChange={handleFieldChange}
      />

      <SellerBankPlaceholderSection />

      <SellerAccountPreferencesSection
        preferences={preferences}
        isEditing={isEditing}
        onPrefChange={handlePrefChange}
      />
    </div>
  )
}
