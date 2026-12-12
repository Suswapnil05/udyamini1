import { useCallback, useEffect, useRef, useState } from 'react'
import { Info, LogIn } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { OnboardingBenefitsSection } from '../../components/seller/onboarding/OnboardingBenefitsSection'
import { OnboardingFormSection } from '../../components/seller/onboarding/OnboardingFormSection'
import { OnboardingHeroSection } from '../../components/seller/onboarding/OnboardingHeroSection'
import { OnboardingSuccessView } from '../../components/seller/onboarding/OnboardingSuccessView'
import {
  DEFAULT_ONBOARDING_DRAFT,
  ONBOARDING_DRAFT_STORAGE_KEY,
  ONBOARDING_SUBMISSIONS_STORAGE_KEY,
} from '../../data/sellerOnboardingData'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { isSupabaseConfigured } from '../../lib/supabase'
import { submitShgApplicationToSupabase } from '../../services/sellerBackendService'
import { generateShgApplicationId, validateOnboardingDraft } from '../../utils/sellerOnboardingValidation'

function readInitialDraft() {
  if (typeof window === 'undefined') return DEFAULT_ONBOARDING_DRAFT
  try {
    const raw = window.localStorage.getItem(ONBOARDING_DRAFT_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return parsed && typeof parsed === 'object'
      ? { ...DEFAULT_ONBOARDING_DRAFT, ...parsed }
      : DEFAULT_ONBOARDING_DRAFT
  } catch {
    return DEFAULT_ONBOARDING_DRAFT
  }
}

function readInitialSubmissions() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(ONBOARDING_SUBMISSIONS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * UDYAMINI SHG Seller Onboarding Page (/seller/onboarding) aligned with Stitch desktop design.
 * Persists drafts and prototype submissions separately in localStorage with zero fake auth or remote storage URLs.
 */
export function SellerOnboardingPage() {
  const { t } = useLanguage()
  const { isAuthenticated, user, applications: dbApplications, refreshAuth } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [draft, setDraft] = useState(readInitialDraft)
  const [submissions, setSubmissions] = useState(readInitialSubmissions)
  const [isReviewMode, setIsReviewMode] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const submitLockRef = useRef(false)

  useEffect(() => {
    try {
      window.localStorage.setItem(ONBOARDING_DRAFT_STORAGE_KEY, JSON.stringify(draft))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [draft])

  useEffect(() => {
    try {
      window.localStorage.setItem(ONBOARDING_SUBMISSIONS_STORAGE_KEY, JSON.stringify(submissions))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [submissions])

  const submittedId = searchParams.get('submitted') || ''
  const combinedSubmissions =
    isSupabaseConfigured && isAuthenticated && Array.isArray(dbApplications) && dbApplications.length > 0
      ? [
          ...dbApplications.map((a) => ({
            id: a.id,
            applicationId: a.application_code,
            submittedAt: a.submitted_at,
            status: a.status,
            shgName: a.shg_name,
            registrationNumber: a.registration_number,
            establishedYear: a.established_year,
            memberCount: a.member_count,
            shgCategory: a.shg_category,
            contactName: a.contact_name,
            mobile: a.mobile,
            email: a.email,
            district: a.district,
            block: a.block,
            gramPanchayat: a.gram_panchayat,
            villageTown: a.village_town,
            fullAddress: a.full_address,
            pinCode: a.pin_code,
            mainCategory: a.main_category,
            productsToSell: a.products_to_sell,
            shortDescription: a.short_description,
            businessExperience: a.business_experience,
            photoDocument: a.photo_doc_name ? { name: a.photo_doc_name } : null,
            certificateDocument: a.certificate_doc_name ? { name: a.certificate_doc_name } : null,
            isPrototypeApplication: false,
          })),
          ...submissions,
        ]
      : submissions

  const activeSubmission = submittedId
    ? combinedSubmissions.find((item) => item.applicationId === submittedId) ||
      combinedSubmissions[0] ||
      null
    : null

  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleFillSample = useCallback(() => {
    setDraft({
      shgName: 'Maa Mangala Women Self-Help Group',
      registrationNumber: 'OD-PRI-SHG-2020-418',
      establishedYear: '2020',
      memberCount: '14',
      shgCategory: 'women-shg',
      contactName: 'Pratima Devi',
      mobile: '9437012345',
      email: 'maamangala.shg@example.in',
      district: 'Puri',
      block: 'Pipili',
      gramPanchayat: 'Danagohiri GP',
      villageTown: 'Pipili',
      fullAddress: 'Near Community Kitchen Hall, Ward 4, Pipili Main Road',
      pinCode: '752104',
      mainCategory: 'pitha',
      productsToSell: 'Sesame Arisa Pitha, Manda Pitha, Homemade Mango Kasundi',
      shortDescription:
        'A 14-member women Self-Help Group in Pipili preparing hygienic homemade Odia pithas and traditional sun-cured coastal pickles.',
      businessExperience: '3-5',
      photoDocument: null,
      certificateDocument: null,
      declarationAccepted: true,
    })
  }, [])

  const handleResetDraft = useCallback(() => {
    setDraft(DEFAULT_ONBOARDING_DRAFT)
    setIsReviewMode(false)
  }, [])

  const handleConfirmSubmit = useCallback(async () => {
    if (submitLockRef.current || isSubmitting) return
    setSubmitError('')
    const errors = validateOnboardingDraft(draft)
    if (Object.keys(errors).length > 0) {
      setIsReviewMode(false)
      return
    }

    if (isSupabaseConfigured) {
      if (!isAuthenticated || !user?.id) {
        setSubmitError('Please sign in first to submit your SHG onboarding application.')
        return
      }
      submitLockRef.current = true
      setIsSubmitting(true)
      try {
        const res = await submitShgApplicationToSupabase({ userId: user.id, draft })
        if (!res.ok || !res.application) {
          setSubmitError(res.error || 'Could not submit application.')
          return
        }
        setSubmissions((prev) => [res.application, ...prev])
        setDraft(DEFAULT_ONBOARDING_DRAFT)
        setIsReviewMode(false)
        await refreshAuth()

        const next = new URLSearchParams(searchParams)
        next.set('submitted', res.application.applicationId)
        setSearchParams(next, { replace: true })

        window.setTimeout(() => {
          scrollToSection('onboarding-wizard-wrap')
        }, 60)
      } finally {
        setIsSubmitting(false)
        window.setTimeout(() => {
          submitLockRef.current = false
        }, 900)
      }
      return
    }

    submitLockRef.current = true
    setIsSubmitting(true)

    try {
      const applicationId = generateShgApplicationId()
      const submissionRecord = {
        applicationId,
        submittedAt: new Date().toISOString(),
        isPrototypeApplication: true,
        shgName: draft.shgName.trim(),
        registrationNumber: draft.registrationNumber.trim(),
        establishedYear: Number(draft.establishedYear),
        memberCount: Number(draft.memberCount),
        shgCategory: draft.shgCategory,
        contactName: draft.contactName.trim(),
        mobile: draft.mobile.trim(),
        email: draft.email.trim(),
        district: draft.district,
        block: draft.block.trim(),
        gramPanchayat: draft.gramPanchayat.trim(),
        villageTown: draft.villageTown.trim(),
        fullAddress: draft.fullAddress.trim(),
        pinCode: draft.pinCode.trim(),
        mainCategory: draft.mainCategory,
        productsToSell: draft.productsToSell.trim(),
        shortDescription: draft.shortDescription.trim(),
        businessExperience: draft.businessExperience,
        photoDocument: draft.photoDocument,
        certificateDocument: draft.certificateDocument,
      }

      setSubmissions((prev) => [submissionRecord, ...prev])
      setDraft(DEFAULT_ONBOARDING_DRAFT)
      setIsReviewMode(false)

      const next = new URLSearchParams(searchParams)
      next.set('submitted', applicationId)
      setSearchParams(next, { replace: true })

      window.setTimeout(() => {
        scrollToSection('onboarding-wizard-wrap')
      }, 60)
    } finally {
      setIsSubmitting(false)
      window.setTimeout(() => {
        submitLockRef.current = false
      }, 900)
    }
  }, [draft, isSubmitting, isAuthenticated, user?.id, refreshAuth, searchParams, setSearchParams])

  const handleStartAnother = useCallback(() => {
    const next = new URLSearchParams(searchParams)
    next.delete('submitted')
    setSearchParams(next, { replace: true })
    setDraft(DEFAULT_ONBOARDING_DRAFT)
    setIsReviewMode(false)
  }, [searchParams, setSearchParams])

  return (
    <div className="bg-surface text-on-surface">
      <OnboardingHeroSection
        onStartRegistration={() => scrollToSection('onboarding-wizard-wrap')}
        onSeeBenefits={() => scrollToSection('onboarding-benefits')}
      />

      <section
        id="onboarding-wizard-wrap"
        className="bg-surface-container-low/75 border-b border-outline-variant"
      >
        <div className="max-w-5xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-lg">
          {/* Backend Auth & Prototype Notice Strip */}
          <div className="rounded-xl border border-mustard/70 bg-tertiary-container/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm text-on-tertiary-container">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
              <p className="font-medium leading-relaxed">
                {isSupabaseConfigured && isAuthenticated
                  ? `Signed in as ${user?.email}. Your application and uploaded documents will be stored securely in Supabase.`
                  : t('onb_proto_notice')}
              </p>
            </div>
            {isSupabaseConfigured && !isAuthenticated ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button to="/login?type=seller&redirect=/seller/onboarding" variant="primary" size="sm" className="gap-1.5">
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t('auth_tab_login')}</span>
                </Button>
                <Button to="/register?type=seller&redirect=/seller/onboarding" variant="outline" size="sm">
                  <span>{t('auth_tab_signup')}</span>
                </Button>
              </div>
            ) : null}
          </div>

          {submitError ? (
            <div role="alert" className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-sm text-error">
              {submitError}
            </div>
          ) : null}

          {activeSubmission ? (
            <OnboardingSuccessView
              submission={activeSubmission}
              onStartAnother={handleStartAnother}
            />
          ) : (
            <OnboardingFormSection
              draft={draft}
              isReviewMode={isReviewMode}
              isSubmitting={isSubmitting}
              onUpdateDraft={setDraft}
              onResetDraft={handleResetDraft}
              onFillSample={handleFillSample}
              onEnterReview={() => {
                setIsReviewMode(true)
                scrollToSection('onboarding-wizard-wrap')
              }}
              onExitReview={() => setIsReviewMode(false)}
              onConfirmSubmit={handleConfirmSubmit}
            />
          )}
        </div>
      </section>

      <OnboardingBenefitsSection />
    </div>
  )
}
