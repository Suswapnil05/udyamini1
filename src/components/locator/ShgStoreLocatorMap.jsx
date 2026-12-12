import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { ODISHA_DEFAULT_BOUNDS, ODISHA_STATE_POLYGON } from '../../data/odishaGeoData'
import { useLanguage } from '../../hooks/useLanguage'

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function createStorePin(isSelected, isExactBusinessPin) {
  const size = isSelected ? 36 : 30
  const bg = isExactBusinessPin ? '#234B38' : '#785915'
  const border = isSelected ? '3px solid #292B27' : '2px solid #FFFFFF'
  return L.divIcon({
    className: 'udyamini-store-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:${border};box-shadow:0 2px 8px rgba(41,43,39,0.28);display:flex;align-items:center;justify-content:center;color:#FFFFFF;cursor:pointer;"><svg viewBox="0 0 24 24" width="${Math.round(size * 0.52)}" height="${Math.round(size * 0.52)}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></div>`,
  })
}

function createCustomerPin() {
  return L.divIcon({
    className: 'udyamini-customer-pin',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:#B96F50;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.3);"></div>`,
  })
}

/**
 * Interactive Leaflet + OpenStreetMap map displaying verified Odisha SHG storefronts
 * and optional consented customer location.
 */
export function ShgStoreLocatorMap({
  stores = [],
  selectedShgId = '',
  customerCoords = null,
  onSelectStore,
  heightClass = 'h-[440px]',
}) {
  const { language } = useLanguage()
  const isOr = language === 'or'
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerGroupRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map)

    L.polygon(ODISHA_STATE_POLYGON, {
      color: '#234B38',
      weight: 1.5,
      dashArray: '5 5',
      fillColor: '#EBF3EB',
      fillOpacity: 0.2,
      interactive: false,
    }).addTo(map)

    const group = L.layerGroup().addTo(map)
    map.fitBounds(ODISHA_DEFAULT_BOUNDS, { padding: [20, 20] })

    mapRef.current = map
    layerGroupRef.current = group

    const timer = setTimeout(() => map.invalidateSize(), 80)
    return () => {
      clearTimeout(timer)
      map.remove()
      mapRef.current = null
      layerGroupRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const group = layerGroupRef.current
    if (!map || !group) return

    group.clearLayers()
    const points = []

    stores.forEach((store) => {
      if (!store.mapPoint) return
      const { lat, lng, isExactBusinessPin } = store.mapPoint
      points.push([lat, lng])
      const isSelected = store.shgId === selectedShgId
      const marker = L.marker([lat, lng], {
        icon: createStorePin(isSelected, isExactBusinessPin),
      })

      const distLabel =
        typeof store.distanceKm === 'number' ? ` • ${store.distanceKm} km` : ''
      const locModeLabel = isExactBusinessPin
        ? isOr
          ? 'ସମ୍ମତ ବ୍ୟବସାୟ ଠିକଣା'
          : 'Public business location'
        : isOr
          ? 'ଜିଲ୍ଲା / ଅଞ୍ଚଳ ସ୍ତରୀୟ'
          : 'District-level hub (exact address private)'

      marker.bindPopup(
        `<div style="min-width:170px;font-family:sans-serif;">
          <strong style="color:#234B38;">${escapeHtml(isOr ? store.nameOr : store.nameEn)}</strong>
          <div style="font-size:12px;color:#4B5048;margin-top:2px;">${escapeHtml(store.district)}${escapeHtml(distLabel)}</div>
          <div style="font-size:11px;color:#785915;margin-top:2px;">${escapeHtml(locModeLabel)}</div>
          <div style="font-size:11px;color:#292B27;margin-top:4px;">${store.products.length} ${isOr ? 'ସାମଗ୍ରୀ' : 'products'}</div>
        </div>`
      )
      marker.on('click', () => {
        if (onSelectStore) onSelectStore(store)
      })
      marker.addTo(group)
    })

    if (customerCoords) {
      points.push([customerCoords.lat, customerCoords.lng])
      L.marker([customerCoords.lat, customerCoords.lng], {
        icon: createCustomerPin(),
      })
        .bindPopup(isOr ? 'ଆପଣଙ୍କ ବର୍ତ୍ତମାନ ସ୍ଥାନ' : 'Your approximate location')
        .addTo(group)
    }

    if (points.length > 0) {
      map.fitBounds(points, { padding: [36, 36], maxZoom: 12 })
    } else {
      map.fitBounds(ODISHA_DEFAULT_BOUNDS, { padding: [20, 20] })
    }
  }, [stores, selectedShgId, customerCoords, onSelectStore, isOr])

  return (
    <div
      ref={containerRef}
      aria-label="Odisha SHG Store Locator Map"
      className={`w-full ${heightClass} rounded-xl border border-outline-variant overflow-hidden z-10`}
    />
  )
}
