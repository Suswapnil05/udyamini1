import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { ODISHA_DEFAULT_BOUNDS, ODISHA_STATE_POLYGON } from '../../../data/odishaGeoData'
import { resolveShipmentTrackingSnapshot, SHIPMENT_STATUS } from '../../../data/sellerDeliveryData'
import { useLanguage } from '../../../hooks/useLanguage'
import { getShipmentStatusMeta } from '../../../utils/sellerDeliveryHelpers'

function createMarkerSvgIcon(kind, isSelected, dataAttr) {
  const palette = {
    origin: { bg: '#234B38', ring: '#CEFBE0', svg: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>' },
    transit: { bg: '#B96F50', ring: '#FFDBCE', svg: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.2"/><circle cx="18.5" cy="18.5" r="2.2"/>' },
    destination: { bg: '#785915', ring: '#FFEFD7', svg: '<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>' },
    delivered: { bg: '#1B5E3F', ring: '#CEFBE0', svg: '<path d="M20 6L9 17l-5-5"/>' },
    exception: { bg: '#BA1A1A', ring: '#FFDAD6', svg: '<path d="M12 9v4m0 4h.01M10.3 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>' },
  }[kind] || { bg: '#234B38', ring: '#FAF8F2', svg: '<circle cx="12" cy="12" r="5"/>' }

  const size = isSelected ? 34 : 28
  const border = isSelected ? `3px solid #292B27` : `2px solid #FFFFFF`
  return L.divIcon({
    className: 'udyamini-map-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div data-sd-map-marker="${dataAttr}" style="width:${size}px;height:${size}px;border-radius:9999px;background:${palette.bg};border:${border};box-shadow:0 2px 8px rgba(41,43,39,0.28);display:flex;align-items:center;justify-content:center;color:#FFFFFF;cursor:pointer;"><svg viewBox="0 0 24 24" width="${Math.round(size * 0.54)}" height="${Math.round(size * 0.54)}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${palette.svg}</svg></div>`,
  })
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Interactive Leaflet + OpenStreetMap visualization showing Odisha pickup origins,
 * current simulated parcel checkpoints, delivery destinations, and routes.
 */
export function OdishaShipmentMap({
  shipments = [],
  selectedOrderId = '',
  activeApp = null,
  onSelectShipment,
  heightClass = 'h-[420px]',
}) {
  const { language, t } = useLanguage()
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
      fillOpacity: 0.22,
      interactive: false,
    }).addTo(map)

    const group = L.layerGroup().addTo(map)
    map.fitBounds(ODISHA_DEFAULT_BOUNDS, { padding: [20, 20] })

    mapRef.current = map
    layerGroupRef.current = group

    const resizeTimer = setTimeout(() => {
      map.invalidateSize()
    }, 80)

    return () => {
      clearTimeout(resizeTimer)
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

    const boundsPoints = []
    const selectedPoints = []

    const visibleList = Array.isArray(shipments) ? shipments : []
    visibleList.forEach((order) => {
      const snap = resolveShipmentTrackingSnapshot(order, activeApp)
      if (!snap?.hasCoordinates) return

      const isSelected = Boolean(selectedOrderId && order.orderId === selectedOrderId)
      const isDimmed = Boolean(selectedOrderId && !isSelected)
      const st = snap.shipmentStatus
      const statusLabel = getShipmentStatusMeta(st, t).label

      const originLatLng = [snap.origin.lat, snap.origin.lng]
      const destLatLng = [snap.destination.lat, snap.destination.lng]
      const currLatLng =
        snap.currentLocation && typeof snap.currentLocation.lat === 'number'
          ? [snap.currentLocation.lat, snap.currentLocation.lng]
          : null

      const lineColor =
        st === SHIPMENT_STATUS.DELIVERY_FAILED || st === SHIPMENT_STATUS.RETURNED_TO_SELLER
          ? '#BA1A1A'
          : st === SHIPMENT_STATUS.DELIVERED || st === SHIPMENT_STATUS.IN_TRANSIT
            ? '#234B38'
            : st === SHIPMENT_STATUS.DISPATCHED
              ? '#B96F50'
              : '#785915'

      const weight = isSelected ? 4.5 : 2.2
      const opacity = isDimmed ? 0.3 : 0.9

      // Draw route legs: completed segment solid, remaining segment dashed
      if (currLatLng && st !== SHIPMENT_STATUS.DELIVERED) {
        L.polyline([originLatLng, currLatLng], {
          color: '#234B38',
          weight,
          opacity,
        })
          .on('click', () => onSelectShipment?.(order.orderId))
          .addTo(group)

        L.polyline([currLatLng, destLatLng], {
          color: lineColor,
          weight,
          opacity,
          dashArray: '7 6',
        })
          .on('click', () => onSelectShipment?.(order.orderId))
          .addTo(group)
      } else {
        L.polyline([originLatLng, destLatLng], {
          color: lineColor,
          weight,
          opacity,
          dashArray: st === SHIPMENT_STATUS.DELIVERED ? null : '6 6',
        })
          .on('click', () => onSelectShipment?.(order.orderId))
          .addTo(group)
      }

      const originLabel = isOr && snap.origin.labelOr ? snap.origin.labelOr : snap.origin.label
      const destLabel =
        isOr && snap.destination.labelOr ? snap.destination.labelOr : snap.destination.label
      const currLabel =
        currLatLng && snap.currentLocation
          ? isOr && snap.currentLocation.labelOr
            ? snap.currentLocation.labelOr
            : snap.currentLocation.label
          : ''

      const distLine =
        snap.distanceRemainingKm !== null
          ? `<div style="margin-top:3px;font-size:11px;color:#464743;">${escapeHtml(t('sd_map_dist_remaining'))}: <strong>${snap.distanceRemainingKm} km</strong></div>`
          : ''

      const popupHtml = `
        <div style="font-family:Recursive,sans-serif;min-width:190px;color:#292B27;">
          <div style="font-weight:700;font-size:12px;color:#234B38;">#${escapeHtml(order.orderId)}</div>
          <div style="font-size:11px;margin-top:2px;"><strong>${escapeHtml(statusLabel)}</strong></div>
          <div style="font-size:11px;margin-top:4px;color:#464743;">${escapeHtml(t('sd_map_pickup'))}: ${escapeHtml(originLabel)}</div>
          ${currLabel ? `<div style="font-size:11px;color:#8E4D30;">${escapeHtml(t('sd_map_current'))}: ${escapeHtml(currLabel)}</div>` : ''}
          <div style="font-size:11px;color:#464743;">${escapeHtml(t('sd_map_dest'))}: ${escapeHtml(destLabel)}</div>
          ${distLine}
          <div style="margin-top:5px;font-size:10px;font-weight:700;color:#785915;">${escapeHtml(t('sd_sim_badge'))}</div>
        </div>
      `

      // Origin Marker
      const originMarker = L.marker(originLatLng, {
        icon: createMarkerSvgIcon('origin', isSelected, `${order.orderId}-origin`),
      })
        .bindTooltip(`#${order.orderId} • ${originLabel}`)
        .bindPopup(popupHtml)
        .on('click', () => onSelectShipment?.(order.orderId))
      originMarker.addTo(group)

      // Current Parcel Location Marker (for active in-transit / dispatched parcels)
      if (
        currLatLng &&
        (st === SHIPMENT_STATUS.IN_TRANSIT ||
          st === SHIPMENT_STATUS.DISPATCHED ||
          st === SHIPMENT_STATUS.DELIVERY_FAILED)
      ) {
        const truckMarker = L.marker(currLatLng, {
          icon: createMarkerSvgIcon(
            st === SHIPMENT_STATUS.DELIVERY_FAILED ? 'exception' : 'transit',
            isSelected,
            `${order.orderId}-current`
          ),
          zIndexOffset: isSelected ? 600 : 300,
        })
          .bindTooltip(`#${order.orderId} • ${currLabel}`)
          .bindPopup(popupHtml)
          .on('click', () => onSelectShipment?.(order.orderId))
        truckMarker.addTo(group)
      }

      // Destination Marker
      const destKind =
        st === SHIPMENT_STATUS.DELIVERED
          ? 'delivered'
          : st === SHIPMENT_STATUS.DELIVERY_FAILED || st === SHIPMENT_STATUS.RETURNED_TO_SELLER
            ? 'exception'
            : 'destination'

      const destMarker = L.marker(destLatLng, {
        icon: createMarkerSvgIcon(destKind, isSelected, `${order.orderId}-dest`),
        zIndexOffset: isSelected ? 500 : 200,
      })
        .bindTooltip(`#${order.orderId} • ${destLabel}`)
        .bindPopup(popupHtml)
        .on('click', () => onSelectShipment?.(order.orderId))
      destMarker.addTo(group)

      const pts = [originLatLng, destLatLng]
      if (currLatLng) pts.push(currLatLng)
      pts.forEach((pt) => {
        boundsPoints.push(pt)
        if (isSelected) selectedPoints.push(pt)
      })
    })

    if (selectedPoints.length >= 2) {
      map.fitBounds(selectedPoints, { padding: [46, 46], maxZoom: 10 })
    } else if (boundsPoints.length >= 2) {
      map.fitBounds(boundsPoints, { padding: [34, 34], maxZoom: 10 })
    } else {
      map.fitBounds(ODISHA_DEFAULT_BOUNDS, { padding: [20, 20] })
    }
  }, [shipments, selectedOrderId, activeApp, isOr, t, onSelectShipment])

  return (
    <div
      ref={containerRef}
      data-sd-leaflet-map
      style={{ backgroundColor: '#FAF8F2' }}
      className={`w-full ${heightClass} rounded-xl border border-outline-variant overflow-hidden z-0`}
    />
  )
}
