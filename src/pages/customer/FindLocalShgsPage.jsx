import { useEffect, useMemo, useState } from 'react'
import {
  BadgeCheck,
  Compass,
  ExternalLink,
  List,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  Store,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ShgStoreLocatorMap } from '../../components/locator/ShgStoreLocatorMap'
import { Button } from '../../components/ui/Button'
import { ProductCard } from '../../components/ui/ProductCard'
import { SmartImage } from '../../components/ui/SmartImage'
import { EXPLORE_DISTRICTS } from '../../data/productsData'
import { useLanguage } from '../../hooks/useLanguage'
import {
  fetchPublicShgStoreDirectory,
  parseStoreLocatorAssistantQuery,
} from '../../services/storeLocatorService'

const STORE_FILTER_PILLS = [
  { id: 'all', en: 'All SHGs', or: 'ସମସ୍ତ SHG' },
  { id: 'traditional-food', en: 'Food', or: 'ଖାଦ୍ୟ' },
  { id: 'pitha', en: 'Pithas', or: 'ପିଠା' },
  { id: 'pickles', en: 'Pickles', or: 'ଆଚାର' },
  { id: 'handicrafts', en: 'Handicrafts', or: 'ହସ୍ତଶିଳ୍ପ' },
  { id: 'pattachitra', en: 'Pattachitra', or: 'ପଟ୍ଟଚିତ୍ର' },
  { id: 'artifacts', en: 'Artifacts', or: 'କଳାକୃତି' },
  { id: 'handloom', en: 'Handloom', or: 'ହସ୍ତତନ୍ତ' },
]

/**
 * Customer-facing AI Store Locator (/find-shgs)
 * Helps buyers discover verified women-led SHGs across Odisha via interactive map,
 * manual district/PIN filters, optional geolocation consent, and natural-language AI search.
 */
export function FindLocalShgsPage() {
  const { language, t } = useLanguage()
  const isOr = language === 'or'

  const [stores, setStores] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedShgId, setSelectedShgId] = useState('')
  const [mobileView, setMobileView] = useState('both') // 'both' | 'map' | 'list'

  const [aiQuery, setAiQuery] = useState('')
  const [assistantNote, setAssistantNote] = useState('')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [pinFilter, setPinFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [verifiedOnly, setVerifiedOnly] = useState(true)
  const [inStockOnly, setInStockOnly] = useState(false)
  const [nearbyOnly, setNearbyOnly] = useState(false)

  const [customerCoords, setCustomerCoords] = useState(null)
  const [locationError, setLocationError] = useState('')
  const [requestingGeo, setRequestingGeo] = useState(false)

  useEffect(() => {
    let active = true
    fetchPublicShgStoreDirectory(customerCoords).then((res) => {
      if (!active) return
      setStores(res.stores)
      if (!selectedShgId && res.stores[0]?.shgId) {
        setSelectedShgId(res.stores[0].shgId)
      }
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [customerCoords, selectedShgId])

  const requestCustomerLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser. Use district or PIN search.')
      return
    }
    setRequestingGeo(true)
    setLocationError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomerCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        })
        setNearbyOnly(true)
        setRequestingGeo(false)
      },
      () => {
        setLocationError('Location permission denied. Showing manual district and PIN search.')
        setRequestingGeo(false)
      },
      { enableHighAccuracy: false, timeout: 8000 }
    )
  }

  const handleAssistantSearch = async (e) => {
    e.preventDefault()
    if (!aiQuery.trim()) return
    const res = await parseStoreLocatorAssistantQuery(aiQuery)
    const f = res.filters || {}
    if (f.district) setDistrictFilter(f.district)
    if (f.pinCode) setPinFilter(f.pinCode)
    if (f.category) setCategoryFilter(f.category)
    if (f.nearbyRequested && !customerCoords) {
      setAssistantNote(
        isOr
          ? 'ନିକଟସ୍ଥ ଦୋକାନ ଦେଖିବା ପାଇଁ "ମୋ ସ୍ଥାନ ବ୍ୟବହାର କରନ୍ତୁ" କ୍ଲିକ୍ କରନ୍ତୁ କିମ୍ବା ଜିଲ୍ଲା ବାଛନ୍ତୁ।'
          : 'Filters applied from your query. Click "Use My Location" if you want distance sorting.'
      )
    } else {
      setAssistantNote(
        isOr
          ? `ଆପଣଙ୍କ ଖୋଜ ଅନୁଯାୟୀ ଫିଲ୍ଟର ପ୍ରୟୋଗ କରାଗଲା (${res.mode})।`
          : `Applied structured filters for "${aiQuery.trim()}" (${res.mode}).`
      )
    }
  }

  const filteredStores = useMemo(() => {
    const q = aiQuery.trim().toLowerCase()
    const pin = pinFilter.trim()

    const list = stores.filter((store) => {
      if (verifiedOnly && !store.isVerified) return false
      if (districtFilter !== 'all') {
        const distMatch =
          store.district.toLowerCase() === districtFilter.toLowerCase() ||
          store.locality.toLowerCase().includes(districtFilter.toLowerCase())
        if (!distMatch) return false
      }
      if (pin && !String(store.pinCode || '').includes(pin)) return false
      if (categoryFilter !== 'all') {
        if (categoryFilter === 'traditional-food') {
          const hasFood = store.categories.some((c) =>
            ['pitha', 'snacks', 'pickles', 'badi', 'sweets', 'organic'].includes(c)
          )
          if (!hasFood) return false
        } else if (!store.categories.includes(categoryFilter)) {
          return false
        }
      }
      if (inStockOnly && !store.products.some((p) => p.availability === 'instock')) return false
      if (nearbyOnly && customerCoords && typeof store.distanceKm === 'number' && store.distanceKm > 150) {
        return false
      }
      if (q && !assistantNote) {
        const hay = [
          store.nameEn,
          store.nameOr,
          store.district,
          store.locality,
          ...store.products.map((p) => p.name),
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    if (customerCoords) {
      return [...list].sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
    }
    return list
  }, [
    stores,
    verifiedOnly,
    districtFilter,
    pinFilter,
    categoryFilter,
    inStockOnly,
    nearbyOnly,
    customerCoords,
    aiQuery,
    assistantNote,
  ])

  const selectedStore =
    filteredStores.find((s) => s.shgId === selectedShgId) || filteredStores[0] || null

  return (
    <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-lg">
      {/* Hero & Natural-Language Assistant */}
      <section className="bg-surface-container-low border border-outline-variant rounded-2xl p-gutter-lg lg:p-gutter-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('loc_badge')}</span>
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={requestCustomerLocation}
            disabled={requestingGeo}
            className="gap-1.5"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{requestingGeo ? t('loc_detecting') : t('loc_use_my_location')}</span>
          </Button>
        </div>

        <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-on-surface">
          {t('loc_title')}
        </h1>
        <p className="font-body text-body-md text-on-surface-variant max-w-2xl">
          {t('loc_subtitle')}
        </p>

        {/* AI Store Locator Assistant Search */}
        <form onSubmit={handleAssistantSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => {
                setAiQuery(e.target.value)
                setAssistantNote('')
              }}
              placeholder={t('loc_assistant_ph')}
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-outline-variant bg-surface text-sm focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="primary" size="md" className="gap-1.5 shrink-0">
            <Sparkles className="w-4 h-4" />
            <span>{t('loc_btn_ask')}</span>
          </Button>
        </form>

        {assistantNote ? (
          <p className="text-xs text-primary font-medium">{assistantNote}</p>
        ) : null}
        {locationError ? <p className="text-xs text-secondary">{locationError}</p> : null}

        {/* Manual District / PIN / Category Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-2">
          <select
            aria-label="Filter by Odisha district"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="min-h-[40px] rounded-lg border border-outline-variant bg-surface px-3 text-sm"
          >
            <option value="all">{t('filter_all_districts')}</option>
            {EXPLORE_DISTRICTS.map((d) => (
              <option key={d.slug} value={d.name}>
                {isOr ? d.nameOr : d.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            maxLength={6}
            value={pinFilter}
            onChange={(e) => setPinFilter(e.target.value.replace(/\D/g, ''))}
            placeholder={isOr ? 'PIN କୋଡ୍ (ଯଥା: 752001)' : 'PIN Code (e.g. 752001)'}
            className="min-h-[40px] rounded-lg border border-outline-variant bg-surface px-3 text-sm tabular-nums"
          />

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="accent-primary"
            />
            <span>{t('loc_filter_verified')}</span>
          </label>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-primary"
            />
            <span>{t('loc_filter_instock')}</span>
          </label>

          <button
            type="button"
            onClick={() => {
              setAiQuery('')
              setAssistantNote('')
              setDistrictFilter('all')
              setPinFilter('')
              setCategoryFilter('all')
              setInStockOnly(false)
              setNearbyOnly(false)
            }}
            className="min-h-[40px] rounded-lg border border-outline-variant bg-surface text-xs font-semibold text-primary hover:bg-surface-container cursor-pointer"
          >
            {t('filter_reset_all')}
          </button>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {STORE_FILTER_PILLS.map((pill) => {
            const active = categoryFilter === pill.id
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setCategoryFilter(pill.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                  active
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-on-surface border-outline-variant hover:border-primary'
                }`}
              >
                {isOr ? pill.or : pill.en}
              </button>
            )
          })}
        </div>
      </section>

      {/* Mobile Map / List Switcher */}
      <div className="flex lg:hidden items-center gap-2">
        <button
          type="button"
          onClick={() => setMobileView('map')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold ${
            mobileView === 'map'
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface border-outline-variant'
          }`}
        >
          <MapIcon className="w-4 h-4" />
          <span>{t('loc_view_map')}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileView('list')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold ${
            mobileView === 'list'
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface border-outline-variant'
          }`}
        >
          <List className="w-4 h-4" />
          <span>{t('loc_view_list')} ({filteredStores.length})</span>
        </button>
      </div>

      {/* Interactive Map + Storefront Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className={`lg:col-span-7 ${mobileView === 'list' ? 'hidden lg:block' : 'block'}`}>
          <ShgStoreLocatorMap
            stores={filteredStores}
            selectedShgId={selectedStore?.shgId || ''}
            customerCoords={customerCoords}
            onSelectStore={(s) => setSelectedShgId(s.shgId)}
          />
        </div>

        <div
          className={`lg:col-span-5 space-y-3 max-h-[440px] overflow-y-auto pr-1 ${
            mobileView === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          {loading ? (
            <div className="bg-surface border border-outline-variant rounded-xl p-6 text-sm text-on-surface-variant">
              {t('loc_loading')}
            </div>
          ) : filteredStores.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-xl p-6 text-sm text-on-surface-variant">
              {t('loc_no_results')}
            </div>
          ) : (
            filteredStores.map((store) => {
              const isSelected = selectedStore?.shgId === store.shgId
              return (
                <button
                  key={store.shgId}
                  type="button"
                  onClick={() => setSelectedShgId(store.shgId)}
                  className={`w-full text-left rounded-xl border p-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-2 border-primary bg-surface-container'
                      : 'border-outline-variant bg-surface hover:border-primary'
                  }`}
                >
                  <div className="w-14 h-14 rounded-lg overflow-hidden border border-outline-variant shrink-0 bg-surface-container-low">
                    <SmartImage
                      src={store.imageUrl}
                      fallbackSrc="/images/hero-women-entrepreneurs.jpg"
                      alt={store.nameEn}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-title font-semibold text-sm text-on-surface truncate">
                        {isOr ? store.nameOr : store.nameEn}
                      </span>
                      {store.isVerified ? (
                        <BadgeCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                      ) : null}
                    </div>
                    <div className="text-xs text-on-surface-variant flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" />
                      <span className="truncate">
                        {store.locality && store.locality !== store.district
                          ? `${store.locality}, ${store.district}`
                          : store.district}
                        {typeof store.distanceKm === 'number' ? ` • ${store.distanceKm} km` : ''}
                      </span>
                    </div>
                    <div className="text-[11px] text-primary">
                      {store.products.length} {isOr ? 'ସାମଗ୍ରୀ' : 'products'} •{' '}
                      {store.categories.slice(0, 3).join(', ')}
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* Selected SHG Storefront Showcase + Connected Marketplace Products */}
      {selectedStore ? (
        <section className="bg-surface border border-outline-variant rounded-2xl p-gutter-lg space-y-gutter-lg shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant pb-4">
            <div className="flex items-start gap-4">
              <div className="w-20 h-20 rounded-xl overflow-hidden border border-outline-variant shrink-0 bg-surface-container-low">
                <SmartImage
                  src={selectedStore.imageUrl}
                  fallbackSrc="/images/hero-women-entrepreneurs.jpg"
                  alt={selectedStore.nameEn}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline font-semibold text-2xl text-on-surface">
                    {isOr ? selectedStore.nameOr : selectedStore.nameEn}
                  </h2>
                  {selectedStore.isVerified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>{t('seller_verified')}</span>
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-on-surface-variant max-w-2xl">
                  {isOr ? selectedStore.descriptionOr : selectedStore.descriptionEn}
                </p>
                <div className="text-xs text-on-surface-variant flex flex-wrap items-center gap-3 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-secondary" />
                    {selectedStore.publicLocationConsented && selectedStore.publicBusinessAddress
                      ? selectedStore.publicBusinessAddress
                      : `${selectedStore.locality}, ${selectedStore.district} (${t('loc_district_privacy_note')})`}
                  </span>
                  {selectedStore.openingHours ? (
                    <span>Hours: {selectedStore.openingHours}</span>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {selectedStore.publicLocationConsented &&
              selectedStore.visibilityMode === 'public_business_location' &&
              selectedStore.mapPoint?.isExactBusinessPin ? (
                <a
                  href={`https://www.openstreetmap.org/directions?to=${selectedStore.mapPoint.lat}%2C${selectedStore.mapPoint.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container text-xs font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{t('loc_directions')}</span>
                </a>
              ) : null}
              <Link
                to={`/explore?district=${encodeURIComponent(selectedStore.district.toLowerCase())}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary hover:opacity-90 text-xs font-semibold"
              >
                <Store className="w-4 h-4" />
                <span>{t('loc_view_store')}</span>
              </Link>
            </div>
          </div>

          {selectedStore.products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
              {selectedStore.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-on-surface-variant">{t('loc_no_products_yet')}</p>
          )}
        </section>
      ) : null}
    </div>
  )
}
