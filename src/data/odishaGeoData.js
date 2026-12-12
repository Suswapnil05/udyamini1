/**
 * Town and district-level reference coordinates across Odisha for interactive SHG
 * delivery map visualization and strictly labelled DEMO DATA shipment simulation.
 * These are approximate civic/district-hub coordinates — NEVER real household GPS.
 */

export const ODISHA_CENTER = [20.45, 84.8]
export const ODISHA_DEFAULT_BOUNDS = [
  [17.85, 81.45],
  [22.55, 87.35],
]

/**
 * Simplified Odisha state perimeter polygon (clockwise lat/lng) for Leaflet base context
 * so Odisha geographical boundaries remain unmistakable alongside OpenStreetMap tiles.
 */
export const ODISHA_STATE_POLYGON = [
  [22.54, 86.72],
  [22.38, 87.12],
  [21.76, 87.48],
  [21.48, 87.02],
  [20.78, 86.98],
  [20.28, 86.68],
  [19.8, 85.85],
  [19.35, 85.05],
  [18.95, 84.62],
  [18.55, 84.32],
  [18.02, 83.42],
  [17.82, 82.22],
  [18.22, 81.48],
  [18.96, 81.98],
  [19.65, 82.12],
  [20.15, 82.58],
  [20.72, 82.68],
  [21.25, 83.25],
  [21.95, 83.45],
  [22.32, 84.08],
  [22.48, 84.98],
  [22.26, 85.88],
  [22.54, 86.72],
]

export const ODISHA_LOCATION_COORDS = {
  bhubaneswar: { name: 'Bhubaneswar', nameOr: 'ଭୁବନେଶ୍ୱର', district: 'Khordha', lat: 20.2961, lng: 85.8245 },
  khordha: { name: 'Khordha', nameOr: 'ଖୋର୍ଦ୍ଧା', district: 'Khordha', lat: 20.1822, lng: 85.616 },
  cuttack: { name: 'Cuttack', nameOr: 'କଟକ', district: 'Cuttack', lat: 20.4625, lng: 85.883 },
  puri: { name: 'Puri', nameOr: 'ପୁରୀ', district: 'Puri', lat: 19.8135, lng: 85.8312 },
  pipili: { name: 'Pipili', nameOr: 'ପିପିଲି', district: 'Puri', lat: 20.1118, lng: 85.8339 },
  raghurajpur: { name: 'Raghurajpur', nameOr: 'ରଘୁରାଜପୁର', district: 'Puri', lat: 19.8825, lng: 85.8281 },
  sambalpur: { name: 'Sambalpur', nameOr: 'ସମ୍ବଲପୁର', district: 'Sambalpur', lat: 21.4669, lng: 83.9812 },
  jharsuguda: { name: 'Jharsuguda', nameOr: 'ଝାରସୁଗୁଡ଼ା', district: 'Jharsuguda', lat: 21.8554, lng: 84.0062 },
  sundargarh: { name: 'Sundargarh Corridor', nameOr: 'ସୁନ୍ଦରଗଡ଼', district: 'Sundargarh', lat: 22.1167, lng: 84.4306 },
  rourkela: { name: 'Rourkela', nameOr: 'ରାଉରକେଲା', district: 'Sundargarh', lat: 22.2604, lng: 84.8536 },
  balasore: { name: 'Balasore', nameOr: 'ବାଲେଶ୍ୱର', district: 'Balasore', lat: 21.4934, lng: 86.9135 },
  bhadrak: { name: 'Bhadrak', nameOr: 'ଭଦ୍ରକ', district: 'Bhadrak', lat: 21.0574, lng: 86.4963 },
  jajpur: { name: 'Jajpur Road', nameOr: 'ଯାଜପୁର ରୋଡ୍', district: 'Jajpur', lat: 20.9493, lng: 86.1228 },
  berhampur: { name: 'Berhampur', nameOr: 'ବ୍ରହ୍ମପୁର', district: 'Ganjam', lat: 19.315, lng: 84.7941 },
  koraput: { name: 'Koraput', nameOr: 'କୋରାପୁଟ', district: 'Koraput', lat: 18.8135, lng: 82.7123 },
  rayagada: { name: 'Rayagada', nameOr: 'ରାୟଗଡ଼ା', district: 'Rayagada', lat: 19.1712, lng: 83.4163 },
  paralakhemundi: { name: 'Paralakhemundi', nameOr: 'ପାରଳାଖେମୁଣ୍ଡି', district: 'Gajapati', lat: 18.778, lng: 84.0937 },
  nayagarh: { name: 'Nayagarh', nameOr: 'ନୟାଗଡ଼', district: 'Nayagarh', lat: 20.1286, lng: 85.0985 },
  kendrapara: { name: 'Kendrapara', nameOr: 'କେନ୍ଦ୍ରାପଡ଼ା', district: 'Kendrapara', lat: 20.5015, lng: 86.422 },
  bargarh: { name: 'Bargarh', nameOr: 'ବରଗଡ଼', district: 'Bargarh', lat: 21.335, lng: 83.6187 },
  angul: { name: 'Angul', nameOr: 'ଅନୁଗୁଳ', district: 'Angul', lat: 20.8409, lng: 85.1012 },
  cuttack_ring: { name: 'Cuttack Ring Road Hub', nameOr: 'କଟକ ରିଙ୍ଗ ରୋଡ୍ ହବ୍', district: 'Cuttack', lat: 20.389, lng: 85.855 },
  baripada: { name: 'Baripada', nameOr: 'ବାରିପଦା', district: 'Mayurbhanj', lat: 21.931, lng: 86.7466 },
  kandhamal: { name: 'Phulbani', nameOr: 'ଫୁଲବାଣୀ', district: 'Kandhamal', lat: 20.4716, lng: 84.2345 },
}

/**
 * Computes approximate Haversine surface distance in kilometers strictly when
 * both coordinate points are provided. Returns null otherwise.
 */
export function calculateDistanceKm(pointA, pointB) {
  if (
    !pointA ||
    !pointB ||
    typeof pointA.lat !== 'number' ||
    typeof pointA.lng !== 'number' ||
    typeof pointB.lat !== 'number' ||
    typeof pointB.lng !== 'number'
  ) {
    return null
  }
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(pointB.lat - pointA.lat)
  const dLng = toRad(pointB.lng - pointA.lng)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(pointA.lat)) *
      Math.cos(toRad(pointB.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.max(0, Math.round(R * c))
}
