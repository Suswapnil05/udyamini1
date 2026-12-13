import { useCallback, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPin,
  Minus,
  PackageCheck,
  Plus,
  ShieldCheck,
  Star,
  Store,
  Truck,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ODISHA_ONBOARDING_DISTRICTS } from '../../data/sellerOnboardingData'
import { useAuth } from '../../hooks/useAuth'
import { useCheckout } from '../../hooks/useCheckout'
import { useLanguage } from '../../hooks/useLanguage'
import {
  DEFAULT_EXTENDED_RADIUS_KM,
  DEFAULT_PREFERRED_RADIUS_KM,
  formatDurationLabel,
  inferOdishaDistrictFromCoords,
  matchShgsForMadeToOrder,
  placeMadeToOrderRequest,
  validateCoordinates,
  validateMtoQuantity,
} from '../../services/mtoFulfilmentService'
import { formatIstDateTime, utcMsToIstParts } from '../../utils/istCalendarUtils'
import { SmartImage } from '../ui/SmartImage'
import { MtoScheduleCalendar } from './MtoScheduleCalendar'

const REASON_LABELS = {
  en: {
    quantity_exceeds_capacity: 'Requested quantity exceeds available daily production capacity.',
    no_available_slot: 'No open production batch slot on the selected date (holiday/cutoff).',
    delivery_area_not_supported: 'No active SHG currently serves that delivery PIN/district.',
    fulfilment_method_unavailable: 'No matching SHG supports that delivery/pickup option.',
    product_or_seller_unavailable: 'No approved, active SHG currently has this product available.',
  },
  or: {
    quantity_exceeds_capacity: 'ଆପଣଙ୍କ ପରିମାଣ ଦୈନିକ ଉତ୍ପାଦନ କ୍ଷମତାଠାରୁ ଅଧିକ ଅଛି।',
    no_available_slot: 'ବଛାଯାଇଥିବା ତାରିଖରେ କୌଣସି ଉତ୍ପାଦନ ସ୍ଲଟ୍ ଖାଲି ନାହିଁ।',
    delivery_area_not_supported: 'ଏହି PIN କୋଡ୍ କିମ୍ବା ଜିଲ୍ଲା ପାଇଁ ବର୍ତ୍ତମାନ କୌଣସି SHG ଉପଲବ୍ଧ ନାହିଁ।',
    fulfilment_method_unavailable: 'ବଛାଯାଇଥିବା ଡେଲିଭରି/ପିକଅପ୍ ପଦ୍ଧତି ଉପଲବ୍ଧ ନାହିଁ।',
    product_or_seller_unavailable: 'ଏହି ସାମଗ୍ରୀ ପାଇଁ କୌଣସି ସକ୍ରିୟ SHG ଉପଲବ୍ଧ ନାହିଁ।',
  },
}

/**
 * Multi-step Made-to-Order Buy Now modal for Perishable Products:
 * Step 1: Quantity, unit, date & fulfilment method (Delivery / Pickup)
 * Step 2: Saved address, manual PIN/district entry, or optional browser geolocation
 * Step 3: Live Nearby SHG Matching comparison + distance & time breakdown
 * Step 4: Final summary, preparation instructions & atomic checkout placement
 */
export function MtoFulfilmentModal({ product, activePrice, activePackLabel, initialQty = 1, onClose }) {
  const { language } = useLanguage()
  const isOr = language === 'or'
  const { isAuthenticated, user, profile } = useAuth()
  const { savedAddresses, draft, refreshCustomerData } = useCheckout()

  const minQty = Math.max(1, Number(product.minimumOrderQuantity ?? product.minOrderQuantity) || 1)
  const maxQty = Math.max(minQty, Number(product.maximumOrderQuantity) || 25)
  const qtyUnit = product.quantityUnit || activePackLabel || 'pack'
  const [{ todayStr }] = useState(() => ({
    todayStr: utcMsToIstParts(Date.now()).dateStr,
  }))

  const [step, setStep] = useState(1) // 1: Quantity, 2: Location, 3: SHG Match + Calendar, 4: Summary, 5: Confirmed
  const [quantity, setQuantity] = useState(Math.max(minQty, Math.min(maxQty, Number(initialQty) || minQty)))
  const [capacityDate, setCapacityDate] = useState(todayStr)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [fulfillmentMethod, setFulfillmentMethod] = useState(
    product.supportsDelivery !== false ? 'delivery' : 'pickup'
  )

  const defaultAddr = savedAddresses?.[0] || null
  const [addressMode, setAddressMode] = useState(defaultAddr ? 'saved' : 'manual')
  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddr?.id || '')
  const [manualAddress, setManualAddress] = useState({
    fullName: draft?.fullName || profile?.full_name || '',
    mobile: draft?.mobile || profile?.mobile || '',
    email: draft?.email || user?.email || '',
    addressLine: draft?.addressLine || '',
    district: draft?.district || 'Khordha',
    pinCode: draft?.pinCode || '751001',
  })
  const [buyerCoords, setBuyerCoords] = useState(null)
  const [locationStatus, setLocationStatus] = useState('idle') // 'idle' | 'requesting' | 'granted' | 'denied' | 'timeout' | 'unavailable'
  const [locationHint, setLocationHint] = useState(null)
  const [geoMessage, setGeoMessage] = useState('')
  const [preferredRadiusKm] = useState(DEFAULT_PREFERRED_RADIUS_KM)
  const [extendedRadiusKm] = useState(DEFAULT_EXTENDED_RADIUS_KM)

  const [matching, setMatching] = useState(false)
  const [matchResult, setMatchResult] = useState({ matches: [], reasons: [] })
  const [sortBy, setSortBy] = useState('nearest')
  const [selectedShg, setSelectedShg] = useState(null)

  const [buyerInstructions, setBuyerInstructions] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('upi')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [placedOrder, setPlacedOrder] = useState(null)

  const qtyCheck = validateMtoQuantity(quantity, minQty, maxQty)
  const subtotal = Number(activePrice || product.price || 0) * quantity

  const effectiveAddress = useMemo(() => {
    if (addressMode === 'saved' && selectedAddressId) {
      const found = (savedAddresses || []).find((a) => a.id === selectedAddressId)
      if (found) {
        return {
          fullName: found.fullName || profile?.full_name || 'UDYAMINI Customer',
          mobile: found.mobile || profile?.mobile || '9000000000',
          email: user?.email || manualAddress.email || '',
          addressLine: found.addressLine || '',
          district: found.district || 'Khordha',
          state: found.state || 'Odisha',
          pinCode: found.pinCode || '',
        }
      }
    }
    if (addressMode === 'live' && buyerCoords) {
      const liveDistrict = locationHint?.district || manualAddress.district || 'Khordha'
      return {
        fullName: manualAddress.fullName || profile?.full_name || 'UDYAMINI Customer',
        mobile: manualAddress.mobile || profile?.mobile || '9000000000',
        email: manualAddress.email || user?.email || '',
        addressLine:
          manualAddress.addressLine ||
          `Live Location (${locationHint?.hubName || liveDistrict}, Odisha)`,
        district: liveDistrict,
        state: 'Odisha',
        pinCode: '',
      }
    }
    return {
      fullName: manualAddress.fullName || profile?.full_name || 'UDYAMINI Customer',
      mobile: manualAddress.mobile || profile?.mobile || '9000000000',
      email: manualAddress.email || user?.email || '',
      addressLine: manualAddress.addressLine || `${manualAddress.district}, Odisha`,
      district: manualAddress.district || 'Khordha',
      state: 'Odisha',
      pinCode: manualAddress.pinCode || '',
    }
  }, [addressMode, selectedAddressId, savedAddresses, manualAddress, profile, user, buyerCoords, locationHint])

  const hasVerifiedRatings = useMemo(
    () => (matchResult.matches || []).some((m) => m.rating !== null && m.reviewCount > 0),
    [matchResult.matches]
  )

  const sortedMatches = useMemo(() => {
    const list = [...(matchResult.matches || [])]
    if (sortBy === 'fastest') {
      return list.sort((a, b) => a.totalMinutes - b.totalMinutes)
    }
    if (sortBy === 'lowest_price') {
      return list.sort((a, b) => a.totalEstimatedPrice - b.totalEstimatedPrice)
    }
    if (sortBy === 'highest_rated' && hasVerifiedRatings) {
      return list.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    }
    return list.sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm
      if (a.distanceKm !== null) return -1
      if (b.distanceKm !== null) return 1
      return a.totalMinutes - b.totalMinutes
    })
  }, [matchResult.matches, sortBy, hasVerifiedRatings])

  const handleRequestLocation = () => {
    setGeoMessage('')
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationStatus('unavailable')
      setGeoMessage(
        isOr
          ? 'ବ୍ରାଉଜର୍ ଲୋକେସନ୍ ସମର୍ଥିତ ନୁହେଁ — PIN କୋଡ୍ ଓ ଜିଲ୍ଲା ବ୍ୟବହାର କରନ୍ତୁ।'
          : 'Browser geolocation is unavailable — please use saved address or manual PIN/district.'
      )
      return
    }
    setLocationStatus('requesting')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const checked = validateCoordinates(pos.coords?.latitude, pos.coords?.longitude)
        if (!checked.valid) {
          setLocationStatus('unavailable')
          setGeoMessage('Received invalid coordinates from device. Please retry or select manually.')
          return
        }
        const hubHint = inferOdishaDistrictFromCoords(checked.lat, checked.lng)
        setBuyerCoords({ lat: checked.lat, lng: checked.lng })
        setLocationHint(hubHint)
        setLocationStatus('granted')
        setAddressMode('live')
        setGeoMessage(
          hubHint
            ? isOr
              ? `ଲୋକେସନ୍ ମିଳିଲା: ${hubHint.district} (${checked.lat.toFixed(4)}, ${checked.lng.toFixed(4)})`
              : `Live location active near ${hubHint.hubName}, ${hubHint.district} (${checked.lat.toFixed(4)}, ${checked.lng.toFixed(4)})`
            : isOr
              ? `ଲୋକେସନ୍ ସଂଯୁକ୍ତ (${checked.lat.toFixed(4)}, ${checked.lng.toFixed(4)})`
              : `Live location attached (${checked.lat.toFixed(4)}, ${checked.lng.toFixed(4)})`
        )
      },
      (err) => {
        if (err?.code === 1) {
          setLocationStatus('denied')
          setGeoMessage(
            isOr
              ? 'ଲୋକେସନ୍ ଅନୁମତି ଅସ୍ୱୀକୃତ — ଆପଣ PIN କୋଡ୍ ଓ ଜିଲ୍ଲା ଦ୍ୱାରା ଜାରି ରଖିପାରିବେ।'
              : 'Location permission denied — continue freely using a saved address or PIN/district.'
          )
        } else if (err?.code === 3) {
          setLocationStatus('timeout')
          setGeoMessage(
            isOr
              ? 'ଲୋକେସନ୍ ସମୟ ସୀମା ଶେଷ ହୋଇଛି — ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ କିମ୍ବା PIN ଦିଅନ୍ତୁ।'
              : 'Location request timed out — click Retry or enter your PIN/district.'
          )
        } else {
          setLocationStatus('unavailable')
          setGeoMessage(
            isOr
              ? 'ଡିଭାଇସ୍ ଲୋକେସନ୍ ଉପଲବ୍ଧ ନାହିଁ — PIN କୋଡ୍ ବ୍ୟବହାର କରନ୍ତୁ।'
              : 'Device position unavailable — please use your saved address or PIN/district.'
          )
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
  }

  const handleFindMatchingShgs = async () => {
    setMatching(true)
    setSubmitError('')
    try {
      const res = await matchShgsForMadeToOrder({
        productId: product.dbId || product.id,
        productSlug: product.slug,
        quantity,
        capacityDate,
        fulfillmentMethod,
        pinCode: addressMode === 'live' ? '' : effectiveAddress.pinCode,
        district: effectiveAddress.district,
        buyerLat: buyerCoords?.lat ?? null,
        buyerLng: buyerCoords?.lng ?? null,
        preferredRadiusKm,
        extendedRadiusKm,
        permissionStatus: locationStatus,
      })
      setMatchResult(res)
      setSelectedShg(res.matches?.[0] || null)
      setStep(3)
    } finally {
      setMatching(false)
    }
  }

  const handleScheduleSelect = useCallback(({ date, slot }) => {
    if (date) setCapacityDate(date)
    setSelectedSlot(slot || null)
  }, [])

  const handleConfirmOrder = async () => {
    if (!selectedShg || submitting) return
    setSubmitError('')

    if (!isAuthenticated) {
      setSubmitError(
        isOr
          ? 'ଅର୍ଡର ନିଶ୍ଚିତ କରିବା ପାଇଁ ଦୟାକରି ପ୍ରଥମେ ଲଗଇନ୍ କରନ୍ତୁ।'
          : 'Please sign in first to atomically reserve production capacity and place your order.'
      )
      return
    }

    setSubmitting(true)
    try {
      const res = await placeMadeToOrderRequest({
        shgId: selectedShg.shgId,
        productId: selectedShg.productId || product.dbId || product.id,
        quantity,
        capacityDate,
        deliveryDate: capacityDate,
        slotId: selectedSlot?.slotId || null,
        slotLabel: selectedSlot?.slotLabel || '',
        fulfillmentMethod,
        customer: {
          fullName: effectiveAddress.fullName,
          mobile: effectiveAddress.mobile,
          email: effectiveAddress.email,
        },
        shippingAddress: {
          addressLine: effectiveAddress.addressLine,
          district: effectiveAddress.district,
          state: effectiveAddress.state || 'Odisha',
          pinCode: effectiveAddress.pinCode,
        },
        paymentMethod,
        buyerInstructions,
        buyerLat: buyerCoords?.lat ?? null,
        buyerLng: buyerCoords?.lng ?? null,
      })

      if (!res.ok) {
        setSubmitError(res.error)
        return
      }
      setPlacedOrder(res.order)
      refreshCustomerData()
      setStep(5)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isOr ? 'ତାଜା Made-to-Order ଅର୍ଡର ପ୍ରକ୍ରିୟା' : 'Made-to-Order Fresh Fulfilment Flow'}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl bg-surface text-on-surface border border-outline-variant rounded-3xl shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <header className="bg-gradient-to-r from-[#6D2E23] via-[#8E4D30] to-[#234B38] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-white/80 font-semibold">
              {isOr ? 'ତାଜା ପ୍ରସ୍ତୁତି ଓ ନିକଟସ୍ଥ SHG ଚୟନ' : 'Fresh Made-to-Order Fulfilment'}
            </p>
            <h2 className="font-headline font-bold text-lg sm:text-xl truncate">
              {isOr ? product.nameOr : product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-full hover:bg-white/15 text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Step Indicator */}
        {step < 5 ? (
          <div className="px-5 py-2.5 bg-surface-container-low border-b border-outline-variant flex flex-wrap items-center gap-2 text-xs font-semibold">
            {[
              { id: 1, label: isOr ? '୧. ପରିମାଣ' : '1. Quantity & Date' },
              { id: 2, label: isOr ? '୨. ଠିକଣା' : '2. Location' },
              { id: 3, label: isOr ? '୩. SHG ବାଛନ୍ତୁ' : '3. Select SHG' },
              { id: 4, label: isOr ? '୪. ନିଶ୍ଚିତ କରନ୍ତୁ' : '4. Confirm Order' },
            ].map((s) => (
              <span
                key={s.id}
                className={`px-2.5 py-1 rounded-full ${
                  step === s.id
                    ? 'bg-primary text-on-primary'
                    : step > s.id
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-variant'
                }`}
              >
                {s.label}
              </span>
            ))}
          </div>
        ) : null}

        {/* Body */}
        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-5">
          {/* STEP 1: QUANTITY & DATE */}
          {step === 1 ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-mustard/60 bg-tertiary-container/40 px-4 py-3 text-xs text-on-tertiary-container flex items-start gap-2">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {isOr
                    ? 'ଅର୍ଡର ନିଶ୍ଚିତ ହେବା ପରେ SHG ଦ୍ୱାରା ଏହି ସାମଗ୍ରୀ ତାଜା ପ୍ରସ୍ତୁତ କରାଯିବ।'
                    : 'Prepared fresh after SHG acceptance. Capacity is verified per date to guarantee freshness.'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-outline-variant p-4 space-y-3">
                  <span className="font-label text-xs text-on-surface-variant">
                    {isOr ? 'ପରିମାଣ ବାଛନ୍ତୁ' : `Select Quantity (${qtyUnit})`}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(minQty, q - 1))}
                      className="w-10 h-10 rounded-lg border border-outline-variant flex items-center justify-center hover:bg-surface-container cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      min={minQty}
                      max={maxQty}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || minQty))}
                      className="w-20 h-10 text-center rounded-lg border border-outline-variant bg-surface font-title font-bold text-base tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      className="w-10 h-10 rounded-lg border border-outline-variant flex items-center justify-center hover:bg-surface-container cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    Min: {minQty} {qtyUnit} • Max: {maxQty} {qtyUnit} • ₹
                    {Number(activePrice || product.price).toLocaleString('en-IN')} / {qtyUnit}
                  </p>
                  {!qtyCheck.valid ? (
                    <p className="text-xs text-error font-medium">
                      Please select an integer quantity between {minQty} and {maxQty}.
                    </p>
                  ) : null}
                </div>

                <div className="rounded-xl border border-outline-variant p-4 space-y-3 bg-surface-container-low">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-on-surface-variant">{isOr ? 'ଆନୁମାନିକ ମୂଲ୍ୟ' : 'Item Subtotal'}</span>
                    <span className="font-headline font-bold text-xl text-primary tabular-nums">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface-variant flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span>
                      {isOr
                        ? 'ସଠିକ୍ IST ତାରିଖ ଓ ସମୟ ସ୍ଲଟ୍ ପରବର୍ତ୍ତୀ ପର୍ଯ୍ୟାୟରେ SHG କ୍ଷମତା ଅନୁଯାୟୀ ଦେଖାଯିବ।'
                        : 'Exact IST (Asia/Kolkata) delivery dates & open production slots load dynamically after SHG matching.'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="font-label text-xs font-semibold text-on-surface">
                  {isOr ? 'ପ୍ରେରଣ ପଦ୍ଧତି' : 'Fulfilment Method'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {product.supportsDelivery !== false ? (
                    <button
                      type="button"
                      onClick={() => setFulfillmentMethod('delivery')}
                      className={`p-3 rounded-xl border text-left flex items-start gap-2.5 cursor-pointer ${
                        fulfillmentMethod === 'delivery'
                          ? 'border-primary bg-primary-container/25'
                          : 'border-outline-variant bg-surface'
                      }`}
                    >
                      <Truck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-sm">{isOr ? 'ହୋମ୍ ଡେଲିଭରି' : 'Local SHG Delivery'}</p>
                        <p className="text-xs text-on-surface-variant">
                          {isOr ? 'ଆପଣଙ୍କ ଠିକଣାରେ ପହଞ୍ଚିବ' : 'Prep + dispatch + estimated travel time'}
                        </p>
                      </div>
                    </button>
                  ) : null}

                  {product.supportsPickup !== false ? (
                    <button
                      type="button"
                      onClick={() => setFulfillmentMethod('pickup')}
                      className={`p-3 rounded-xl border text-left flex items-start gap-2.5 cursor-pointer ${
                        fulfillmentMethod === 'pickup'
                          ? 'border-primary bg-primary-container/25'
                          : 'border-outline-variant bg-surface'
                      }`}
                    >
                      <Store className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-sm">{isOr ? 'SHG କେନ୍ଦ୍ରରୁ ପିକଅପ୍' : 'Self-Pickup from SHG'}</p>
                        <p className="text-xs text-on-surface-variant">
                          {isOr ? '₹0 ଡେଲିଭରି ଶୁଳ୍କ • ଯାତ୍ରା ସମୟ ଯୋଗ ହେବ ନାହିଁ' : '₹0 delivery fee • No travel time added'}
                        </p>
                      </div>
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={!qtyCheck.valid}
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary font-semibold text-sm disabled:opacity-50 cursor-pointer"
                >
                  <span>{isOr ? 'ପରବର୍ତ୍ତୀ: ଠିକଣା' : 'Continue to Location'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : null}

          {/* STEP 2: DELIVERY LOCATION */}
          {step === 2 ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/35 bg-primary-container/15 px-4 py-3">
                <div className="text-xs text-on-surface-variant space-y-0.5 flex-1 min-w-[220px]">
                  <p className="font-semibold text-on-surface flex items-center gap-1.5">
                    <LocateFixed className="w-3.5 h-3.5 text-primary" />
                    <span>
                      {isOr ? 'ଲାଇଭ୍ GPS ଲୋକେସନ୍ (ଇଚ୍ଛାଧୀନ)' : 'Live GPS Location (Optional)'}
                    </span>
                  </p>
                  <p>
                    {locationStatus === 'requesting'
                      ? isOr
                        ? 'ଆପଣଙ୍କ ବର୍ତ୍ତମାନର ଲୋକେସନ୍ ଚିହ୍ନଟ କରାଯାଉଛି...'
                        : 'Detecting your current location (waiting for browser permission/GPS)...'
                      : geoMessage ||
                        'Grant location permission to sort nearby SHGs by distance, or continue with saved/manual address.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={locationStatus === 'requesting'}
                    onClick={handleRequestLocation}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-primary bg-surface text-primary text-xs font-semibold hover:bg-primary-container/25 disabled:opacity-60 cursor-pointer"
                  >
                    <LocateFixed className={`w-3.5 h-3.5 ${locationStatus === 'requesting' ? 'animate-pulse' : ''}`} />
                    <span>
                      {locationStatus === 'requesting'
                        ? 'Detecting...'
                        : locationStatus === 'timeout' || locationStatus === 'unavailable' || locationStatus === 'denied'
                          ? 'Retry Location'
                          : locationStatus === 'granted'
                            ? 'Refresh GPS'
                            : isOr
                              ? 'ମୋ ଲୋକେସନ୍ ବ୍ୟବହାର କରନ୍ତୁ'
                              : 'Use Current Location'}
                    </span>
                  </button>
                  {addressMode === 'live' ? (
                    <button
                      type="button"
                      onClick={() => setAddressMode(savedAddresses?.length ? 'saved' : 'manual')}
                      className="text-xs font-semibold underline text-on-surface-variant cursor-pointer"
                    >
                      Enter PIN instead
                    </button>
                  ) : null}
                </div>
              </div>

              {savedAddresses?.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-xs font-semibold text-on-surface">
                      {isOr ? 'ସଂରକ୍ଷିତ ଠିକଣା' : 'Saved Addresses'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAddressMode(addressMode === 'saved' ? 'manual' : 'saved')}
                      className="text-xs font-semibold text-primary underline cursor-pointer"
                    >
                      {addressMode === 'saved'
                        ? isOr
                          ? '+ ନୂଆ ଠିକଣା / PIN ଦିଅନ୍ତୁ'
                          : '+ Enter New Address / PIN'
                        : isOr
                          ? 'ସଂରକ୍ଷିତ ଠିକଣା ବ୍ୟବହାର କରନ୍ତୁ'
                          : 'Use Saved Address'}
                    </button>
                  </div>

                  {addressMode === 'saved' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {savedAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => setSelectedAddressId(addr.id)}
                          className={`p-3 rounded-xl border text-left text-xs space-y-1 cursor-pointer ${
                            selectedAddressId === addr.id
                              ? 'border-primary bg-primary-container/25'
                              : 'border-outline-variant bg-surface'
                          }`}
                        >
                          <p className="font-semibold text-on-surface">{addr.fullName}</p>
                          <p className="text-on-surface-variant line-clamp-2">{addr.addressLine}</p>
                          <p className="font-medium text-primary">
                            {addr.district} • PIN {addr.pinCode}
                          </p>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {addressMode === 'manual' || (!savedAddresses?.length && addressMode !== 'live') ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-outline-variant p-4 bg-surface-container-low">
                  <input
                    type="text"
                    value={manualAddress.fullName}
                    onChange={(e) => setManualAddress({ ...manualAddress, fullName: e.target.value })}
                    placeholder={isOr ? 'ପୂର୍ଣ୍ଣ ନାମ' : 'Full Name'}
                    className="h-10 px-3 rounded-lg border border-outline-variant bg-surface text-sm"
                  />
                  <input
                    type="tel"
                    value={manualAddress.mobile}
                    onChange={(e) => setManualAddress({ ...manualAddress, mobile: e.target.value })}
                    placeholder={isOr ? 'ମୋବାଇଲ୍ ନମ୍ବର' : 'Mobile Number'}
                    className="h-10 px-3 rounded-lg border border-outline-variant bg-surface text-sm tabular-nums"
                  />
                  <input
                    type="text"
                    value={manualAddress.addressLine}
                    onChange={(e) => setManualAddress({ ...manualAddress, addressLine: e.target.value })}
                    placeholder={isOr ? 'ଘର / ସାହି ଠିକଣା' : 'Delivery Address Line'}
                    className="h-10 px-3 rounded-lg border border-outline-variant bg-surface text-sm sm:col-span-2"
                  />
                  <select
                    value={manualAddress.district}
                    onChange={(e) => setManualAddress({ ...manualAddress, district: e.target.value })}
                    className="h-10 px-3 rounded-lg border border-outline-variant bg-surface text-sm"
                  >
                    {ODISHA_ONBOARDING_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={6}
                    value={manualAddress.pinCode}
                    onChange={(e) =>
                      setManualAddress({ ...manualAddress, pinCode: e.target.value.replace(/\D/g, '') })
                    }
                    placeholder="PIN Code (e.g. 751001)"
                    className="h-10 px-3 rounded-lg border border-outline-variant bg-surface text-sm tabular-nums"
                  />
                </div>
              ) : null}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-outline-variant text-sm cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{isOr ? 'ପଛକୁ' : 'Back'}</span>
                </button>
                <button
                  type="button"
                  disabled={matching || (!effectiveAddress.pinCode && !effectiveAddress.district)}
                  onClick={handleFindMatchingShgs}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary font-semibold text-sm disabled:opacity-50 cursor-pointer"
                >
                  <span>
                    {matching
                      ? isOr
                        ? 'ନିକଟସ୍ଥ SHG ଖୋଜୁଛି...'
                        : 'Finding Matching SHGs...'
                      : isOr
                        ? 'ଉପଲବ୍ଧ SHG ଦେଖନ୍ତୁ'
                        : 'Find Available SHGs'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : null}

          {/* STEP 3: MATCHING SHGs COMPARISON */}
          {step === 3 ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-on-surface-variant">
                  {sortedMatches.length > 0
                    ? `${sortedMatches.length} eligible SHG(s) for ${quantity} ${qtyUnit} (${effectiveAddress.district})`
                    : isOr
                      ? 'କୌଣସି ଯୋଗ୍ୟ SHG ମିଳିଲା ନାହିଁ'
                      : 'No qualifying SHGs found for these criteria'}
                </p>

                {sortedMatches.length > 0 ? (
                  <select
                    aria-label="Sort matching SHGs"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-outline-variant bg-surface text-xs font-medium"
                  >
                    <option value="nearest">Nearest SHG</option>
                    <option value="fastest">Fastest Fulfilment</option>
                    <option value="lowest_price">Lowest Total Price</option>
                    {hasVerifiedRatings ? <option value="highest_rated">Highest Rated</option> : null}
                  </select>
                ) : null}
              </div>

              {sortedMatches.length > 0 && matchResult.matchTierUsed ? (
                <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2 text-xs text-on-surface-variant">
                  {matchResult.matchTierUsed === 'preferred_radius'
                    ? `Matched within ${preferredRadiusKm} km preferred radius using verified public SHG coordinates.`
                    : matchResult.matchTierUsed === 'extended_radius'
                      ? `Extended radius match: No SHGs inside ${preferredRadiusKm} km; showing eligible SHGs within ${extendedRadiusKm} km.`
                      : matchResult.matchTierUsed === 'service_area_pin_district'
                        ? `Matched via ${effectiveAddress.district} / PIN service coverage (exact GPS distance unavailable until SHG registers public workshop coordinates).`
                        : `No nearby SHG with registered coordinates in ${effectiveAddress.district}. Showing verified regional Odisha SHG(s) offering this item (${fulfillmentMethod === 'pickup' ? 'pickup' : 'regional dispatch'}).`}
                </div>
              ) : null}

              {sortedMatches.length === 0 ? (
                <div className="rounded-2xl border border-secondary/40 bg-secondary-container/35 p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-secondary font-title font-semibold text-sm">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>{isOr ? 'ଏହି ଅନୁରୋଧ ପାଇଁ SHG ଉପଲବ୍ଧ ନାହିଁ' : 'No Matching SHGs Qualified'}</span>
                  </div>
                  <ul className="list-disc pl-5 text-xs text-on-surface-variant space-y-1">
                    {(matchResult.reasons?.length
                      ? matchResult.reasons
                      : ['delivery_area_not_supported']
                    ).map((code) => (
                      <li key={code}>
                        {(isOr ? REASON_LABELS.or[code] : REASON_LABELS.en[code]) || code}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-on-surface-variant pt-1">
                    Suggestion: Try changing the delivery PIN/district, lowering requested quantity, or switching between Delivery and SHG Pickup.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sortedMatches.map((m) => {
                    const isSelected = selectedShg?.shgId === m.shgId
                    return (
                      <div
                        key={`${m.shgId}-${m.productId}`}
                        onClick={() => setSelectedShg(m)}
                        className={`rounded-2xl border p-4 transition-colors cursor-pointer space-y-3 ${
                          isSelected
                            ? 'border-2 border-primary bg-primary-container/15'
                            : 'border-outline-variant bg-surface hover:border-primary/60'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <SmartImage
                              src={m.imageUrl}
                              fallbackSrc="/images/traditional-pitha-platter.jpg"
                              alt={m.shgNameEn}
                              className="w-16 h-16 rounded-xl object-cover border border-outline-variant shrink-0"
                            />
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3 className="font-headline font-bold text-base text-on-surface">
                                  {isOr ? m.shgNameOr : m.shgNameEn}
                                </h3>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[10px] font-semibold">
                                  <BadgeCheck className="w-3 h-3" />
                                  Verified SHG
                                </span>
                                {m.matchTier === 'extended_radius' ? (
                                  <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[10px] font-semibold">
                                    Extended Radius (10–25 km)
                                  </span>
                                ) : m.matchTier === 'pickup_or_regional_fallback' ? (
                                  <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-semibold">
                                    Regional SHG • {m.district}
                                  </span>
                                ) : null}
                              </div>
                              <p className="text-xs text-on-surface-variant flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" />
                                <span>
                                  {m.publicLocality}, {m.district} •{' '}
                                  {m.distanceKm !== null
                                    ? `${m.distanceKm} km away`
                                    : m.hasPublicCoords
                                      ? 'District service match'
                                      : 'Distance unavailable (public GPS coords pending)'}
                                </span>
                              </p>
                              <div className="flex flex-wrap gap-2 text-[11px] text-on-surface-variant">
                                <span>Available capacity: {m.availableCapacity} {m.quantityUnit}</span>
                                <span>• Slot: {m.earliestSlot}</span>
                                {m.supportsPickup ? <span>• Pickup supported</span> : null}
                                {m.rating !== null && m.reviewCount > 0 ? (
                                  <span className="inline-flex items-center gap-0.5 text-on-surface font-semibold">
                                    • <Star className="w-3 h-3 text-tertiary fill-tertiary" /> {m.rating.toFixed(1)} ({m.reviewCount})
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="font-headline font-bold text-xl text-primary tabular-nums">
                              ₹{m.totalEstimatedPrice.toLocaleString('en-IN')}
                            </p>
                            <p className="text-[11px] text-on-surface-variant tabular-nums">
                              {m.quantity} × ₹{m.unitPrice} + ₹{m.deliveryFee} fee
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl bg-surface-container-low px-3 py-2 text-[11px]">
                          <span>
                            <strong>Prep:</strong> {formatDurationLabel(m.prepMinutes, language)}
                          </span>
                          <span>
                            <strong>{fulfillmentMethod === 'pickup' ? 'Pickup:' : 'Travel:'}</strong>{' '}
                            {fulfillmentMethod === 'pickup'
                              ? '0 mins (Self-pickup)'
                              : m.travelMinutes !== null
                                ? `${formatDurationLabel(m.travelMinutes + m.handlingMinutes, language)} (approx.)`
                                : 'Travel est. pending SHG coords'}
                          </span>
                          <span className="text-primary font-semibold">
                            Total Est.: ~{formatDurationLabel(m.totalMinutes, language)}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {selectedShg ? (
                <MtoScheduleCalendar
                  shg={selectedShg}
                  product={product}
                  quantity={quantity}
                  fulfillmentMethod={fulfillmentMethod}
                  selectedDate={capacityDate}
                  selectedSlot={selectedSlot}
                  onSelectSchedule={handleScheduleSelect}
                />
              ) : null}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-outline-variant text-sm cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{isOr ? 'ପଛକୁ' : 'Change Location'}</span>
                </button>
                <button
                  type="button"
                  disabled={!selectedShg || !selectedSlot}
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary font-semibold text-sm disabled:opacity-50 cursor-pointer"
                >
                  <span>{isOr ? 'ସାରାଂଶ ଦେଖନ୍ତୁ' : 'Review & Confirm'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : null}

          {/* STEP 4: FINAL ORDER SUMMARY & ATOMIC CHECKOUT */}
          {step === 4 && selectedShg ? (
            <div className="space-y-4">
              {submitError ? (
                <div role="alert" className="rounded-xl border border-error/40 bg-secondary-container px-4 py-3 text-xs text-error font-medium">
                  {submitError}{' '}
                  {!isAuthenticated ? (
                    <Link to={`/login?redirect=${encodeURIComponent(`/products/${product.slug}`)}`} className="underline font-bold ml-1">
                      Sign In
                    </Link>
                  ) : null}
                </div>
              ) : null}

              <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title font-semibold text-on-surface">
                    {isOr ? selectedShg.shgNameOr : selectedShg.shgNameEn}
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container font-semibold">
                    {fulfillmentMethod === 'pickup' ? 'SHG Pickup' : 'Local Delivery'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-on-surface-variant">
                  <p>
                    <strong>Item:</strong> {quantity} × {product.name} ({qtyUnit})
                  </p>
                  <p>
                    <strong>Scheduled Date & Slot:</strong> {capacityDate} • {selectedSlot?.slotLabel || selectedShg.earliestSlot} (Asia/Kolkata IST)
                  </p>
                  <p>
                    <strong>Preparation Completion:</strong> ~{selectedSlot?.prepCompleteAt ? formatIstDateTime(selectedSlot.prepCompleteAt, language) : formatDurationLabel(selectedShg.prepMinutes, language)}
                  </p>
                  <p>
                    <strong>{fulfillmentMethod === 'pickup' ? 'Ready for Pickup:' : 'Estimated Delivery:'}</strong>{' '}
                    ~{selectedSlot?.estimatedArrivalAt ? formatIstDateTime(selectedSlot.estimatedArrivalAt, language) : formatDurationLabel(selectedShg.totalMinutes, language)} (approx.)
                  </p>
                  <p className="sm:col-span-2">
                    <strong>{fulfillmentMethod === 'pickup' ? 'Pickup Locality:' : 'Delivery To:'}</strong>{' '}
                    {fulfillmentMethod === 'pickup'
                      ? selectedShg.publicPickupPoint || `${selectedShg.publicLocality}, ${selectedShg.district}`
                      : `${effectiveAddress.addressLine}, ${effectiveAddress.district} ${effectiveAddress.pinCode}`}
                  </p>
                </div>

                <div className="border-t border-outline-variant pt-2.5 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>Product Subtotal</span>
                    <span className="tabular-nums">₹{(selectedShg.unitPrice * quantity).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span className="tabular-nums">₹{selectedShg.deliveryFee.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-primary pt-1">
                    <span>Estimated Total (Verified Server-Side at Placement)</span>
                    <span className="tabular-nums">₹{selectedShg.totalEstimatedPrice.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-on-surface">
                  {isOr ? 'ବିଶେଷ ପ୍ରସ୍ତୁତି ନିର୍ଦ୍ଦେଶ (ଇଚ୍ଛାଧୀନ)' : 'Preparation Instructions for SHG (Optional)'}
                </span>
                <textarea
                  rows={2}
                  value={buyerInstructions}
                  onChange={(e) => setBuyerInstructions(e.target.value)}
                  placeholder="e.g. Less sweet, pack separately, call before dispatch..."
                  className="w-full p-3 rounded-xl border border-outline-variant bg-surface text-sm"
                />
              </label>

              <div className="flex flex-wrap gap-3 text-xs">
                {['upi', 'cod', 'card'].map((pm) => (
                  <label
                    key={pm}
                    className={`px-3 py-2 rounded-xl border cursor-pointer font-semibold uppercase ${
                      paymentMethod === pm ? 'border-primary bg-primary-container/25 text-primary' : 'border-outline-variant'
                    }`}
                  >
                    <input
                      type="radio"
                      name="mto-payment"
                      value={pm}
                      checked={paymentMethod === pm}
                      onChange={() => setPaymentMethod(pm)}
                      className="mr-1.5 accent-primary"
                    />
                    {pm}
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-outline-variant text-sm cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmOrder}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary font-semibold text-sm disabled:opacity-50 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{submitting ? 'Reserving Capacity & Placing...' : 'Confirm Made-to-Order'}</span>
                </button>
              </div>
            </div>
          ) : null}

          {/* STEP 5: CONFIRMED */}
          {step === 5 && placedOrder ? (
            <div className="rounded-2xl border border-primary/40 bg-primary-container/25 p-5 space-y-4">
              <div className="flex items-center gap-2.5 text-primary font-headline font-bold text-xl">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <span>Made-to-Order Request Confirmed!</span>
              </div>
              <p className="text-sm text-on-surface">
                Order Reference: <strong className="tabular-nums">#{placedOrder.orderNumber}</strong>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-on-surface-variant">
                <span>Scheduled Date: <strong>{placedOrder.deliveryDate || capacityDate}</strong> (IST)</span>
                <span>Selected Time Slot: <strong>{placedOrder.slotLabel || selectedSlot?.slotLabel || 'Standard Batch'}</strong></span>
                <span>Total Verified Server-Side: ₹{Number(placedOrder.totalPayable || 0).toLocaleString('en-IN')}</span>
                <span>Estimated Total Time: ~{formatDurationLabel(placedOrder.totalMinutes, language)}</span>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/account?tab=orders"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold"
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>Track Order & Preparation Updates</span>
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-outline-variant text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
