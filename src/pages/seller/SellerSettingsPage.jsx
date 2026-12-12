import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Building2, CheckCircle2, Info, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SellerAccountPreferencesSection } from '../../components/seller/settings/SellerAccountPreferencesSection'
import { SellerBankPlaceholderSection } from '../../components/seller/settings/SellerBankPlaceholderSection'
import { SellerBusinessInfoSection } from '../../components/seller/settings/SellerBusinessInfoSection'
import { SellerContactAddressSection } from '../../components/seller/settings/SellerContactAddressSection'
import { SellerProfileAvatarCard } from '../../components/seller/settings/SellerProfileAvatarCard'
import { SellerPublicLocationSection } from '../../components/seller/settings/SellerPublicLocationSection'
import {
  fetchSellerPublicLocation,
  saveSellerPublicLocation,
} from '../../services/storeLocatorService'
import {
  DEFAULT_SELLER_PREFERENCES,
  readResolvedSellerApplications,
  readSellerPreferencesForApp,
  saveProfileOverrideForApp,
  saveSellerPreferencesForApp,
} from '../../data/sellerSettingsData'
import { dispatchSellerWorkspaceSync, useActiveSellerWorkspace } from '../../hooks/useActiveSellerWorkspace'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchSellerPreferencesFromSupabase,
  resolveSellerAvatarUrl,
  saveSellerSettingsToSupabase,
} from '../../services/sellerSettingsService'
import {
  validateSellerProfileImage,
  validateSellerSettingsForm,
} from '../../utils/sellerSettingsValidation'

function buildFormFromApp(app, userProfile = null) {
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
      profileImagePath: '',
      profileImage: null,
    }
  }
  const avatarUrl = app.profileImagePath
    ? resolveSellerAvatarUrl(app.profileImagePath)
    : app.profileImage?.previewUrl || ''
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
    contactName: app.contactName || userProfile?.full_name || '',
    mobile: app.mobile || userProfile?.mobile || '',
    email: app.email || userProfile?.email || '',
    state: app.state || 'Odisha',
    district: app.district || 'Khordha',
    block: app.block || '',
    villageTown: app.villageTown || '',
    fullAddress: app.fullAddress || '',
    pinCode: app.pinCode || '',
    profileImagePath: app.profileImagePath || '',
    profileImage: avatarUrl
      ? { name: 'SHG Logo', previewUrl: avatarUrl, storagePath: app.profileImagePath || '' }
      : app.profileImage || null,
  }
}

/**
 * Seller Profile & Business Settings page (/seller/settings) persisted to Supabase
 * (`profiles`, `shgs`, `seller_preferences`, `user-avatars` bucket) when authenticated.
 */
export function SellerSettingsPage() {
  const { language, t } = useLanguage()
  const {
    useBackend,
    user,
    profile,
    refreshAuth,
    applications,
    activeApp,
    activeAppId,
    activeShgId,
    selectWorkspace,
  } = useActiveSellerWorkspace()

  const [formState, setFormState] = useState(() => ({
    key: activeAppId,
    form: buildFormFromApp(activeApp, profile),
  }))
  const [prefsState, setPrefsState] = useState(() => ({
    key: activeShgId || activeAppId,
    prefs: useBackend ? { ...DEFAULT_SELLER_PREFERENCES } : readSellerPreferencesForApp(activeAppId),
  }))
  const [pendingAvatarFile, setPendingAvatarFile] = useState(null)
  const [avatarRemoved, setAvatarRemoved] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [imageError, setImageError] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [publicLoc, setPublicLoc] = useState({
    district: activeApp?.district || 'Khordha',
    block: activeApp?.block || '',
    villageLocality: activeApp?.villageTown || '',
    pinCode: activeApp?.pinCode || '',
    publicBusinessAddress: '',
    publicPickupPoint: '',
    latitude: '',
    longitude: '',
    visibilityMode: 'district_only',
    publicLocationConsented: false,
    openingHours: '',
  })
  const [savingLoc, setSavingLoc] = useState(false)
  const [locFeedback, setLocFeedback] = useState('')

  useEffect(() => {
    let active = true
    const scopeId = activeShgId || activeAppId
    if (!scopeId) return undefined
    fetchSellerPublicLocation(scopeId).then((loaded) => {
      if (active && loaded) setPublicLoc(loaded)
    })
    return () => {
      active = false
    }
  }, [activeShgId, activeAppId])

  const handleSavePublicLocation = async () => {
    setSavingLoc(true)
    setLocFeedback('')
    const res = await saveSellerPublicLocation({
      shgId: activeShgId || activeAppId,
      location: publicLoc,
    })
    setSavingLoc(false)
    setLocFeedback(res.ok ? t('ss_loc_saved') : res.error || 'Unable to save public location.')
  }

  useEffect(() => {
    if (!useBackend || !activeShgId) return undefined
    let active = true
    fetchSellerPreferencesFromSupabase(activeShgId).then((loadedPrefs) => {
      if (active) {
        setPrefsState({ key: activeShgId, prefs: loadedPrefs })
      }
    })
    return () => {
      active = false
    }
  }, [useBackend, activeShgId])

  const currentFormKey = `${activeAppId}:${activeApp?.shgName || ''}:${activeApp?.profileImagePath || ''}`
  const form =
    formState.key === currentFormKey ? formState.form : buildFormFromApp(activeApp, profile)
  const setForm = useCallback(
    (updater) => {
      setFormState((prev) => {
        const base =
          prev.key === currentFormKey ? prev.form : buildFormFromApp(activeApp, profile)
        const nextForm = typeof updater === 'function' ? updater(base) : updater
        return { key: currentFormKey, form: nextForm }
      })
    },
    [currentFormKey, activeApp, profile]
  )

  const currentPrefsKey = useBackend ? activeShgId || activeAppId : activeAppId
  const preferences =
    prefsState.key === currentPrefsKey
      ? prefsState.prefs
      : useBackend
        ? { ...DEFAULT_SELLER_PREFERENCES }
        : readSellerPreferencesForApp(activeAppId)

  const setPreferences = useCallback(
    (updater) => {
      setPrefsState((prev) => {
        const base =
          prev.key === currentPrefsKey
            ? prev.prefs
            : useBackend
              ? { ...DEFAULT_SELLER_PREFERENCES }
              : readSellerPreferencesForApp(activeAppId)
        const nextPrefs = typeof updater === 'function' ? updater(base) : updater
        return { key: currentPrefsKey, prefs: nextPrefs }
      })
    },
    [currentPrefsKey, useBackend, activeAppId]
  )

  const syncFromStorage = useCallback(
    (targetAppId) => {
      if (useBackend) {
        setFormState({ key: currentFormKey, form: buildFormFromApp(activeApp, profile) })
        setPendingAvatarFile(null)
        setAvatarRemoved(false)
        return
      }
      const resolvedList = readResolvedSellerApplications()
      const nextActive =
        resolvedList.find((item) => item.applicationId === targetAppId) || resolvedList[0] || null
      setFormState({ key: targetAppId, form: buildFormFromApp(nextActive) })
      setPrefsState({
        key: nextActive?.applicationId || '',
        prefs: readSellerPreferencesForApp(nextActive?.applicationId || ''),
      })
    },
    [useBackend, currentFormKey, activeApp, profile]
  )

  const handleSelectApp = (nextAppId) => {
    selectWorkspace(nextAppId)
    setPendingAvatarFile(null)
    setAvatarRemoved(false)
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
    setPendingAvatarFile(file)
    setAvatarRemoved(false)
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
    setPendingAvatarFile(null)
    setAvatarRemoved(true)
    setForm((prev) => ({ ...prev, profileImage: null, profileImagePath: '' }))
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

  const handleSave = async () => {
    if (!activeAppId || isSaving) return
    const validationErrors = validateSellerSettingsForm(form)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      setFeedback({ type: 'error', message: t('ss_err_validation_banner') })
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (useBackend) {
      if (!activeShgId || !user?.id) {
        setFeedback({
          type: 'error',
          message:
            'Your SHG onboarding application must be approved before business profile settings can be saved to the database.',
        })
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }

      setIsSaving(true)
      const res = await saveSellerSettingsToSupabase({
        userId: user.id,
        shgId: activeShgId,
        form,
        preferences,
        preferredLanguage: language,
        avatarFile: pendingAvatarFile,
        removeAvatar: avatarRemoved,
      })
      setIsSaving(false)

      if (!res.ok) {
        setFeedback({ type: 'error', message: res.error || t('ss_err_save_failed') })
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }

      setPendingAvatarFile(null)
      setAvatarRemoved(false)
      await refreshAuth()
      dispatchSellerWorkspaceSync({ updatedShgId: activeShgId })
      setIsEditing(false)
      setFeedback({ type: 'success', message: t('ss_msg_saved_ok') })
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

      {/* Backend Persistence Notice */}
      <div
        role="note"
        className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-on-tertiary-container"
      >
        <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          {useBackend
            ? activeShgId
              ? `Connected to ${activeApp.shgName} (${activeApp.verificationStatus}). Verification & bank fields remain locked for security.`
              : 'Your SHG onboarding application is awaiting verification approval before an active SHG business profile is provisioned.'
            : t('ss_proto_override_notice')}
        </span>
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

      <SellerPublicLocationSection
        location={publicLoc}
        onChange={setPublicLoc}
        onSave={handleSavePublicLocation}
        saving={savingLoc}
        feedback={locFeedback}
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
