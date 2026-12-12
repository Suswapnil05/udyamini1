import { SHG_REGISTRY_126 } from '../data/shgRegistryData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const REGISTRY_BY_CODE = new Map(SHG_REGISTRY_126.map((item) => [item.shgCode, item]))

function normalizeKey(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function mapLiveShgToDirectoryItem(row) {
  const code = String(row.shg_code || '').trim()
  const matchedMeta = REGISTRY_BY_CODE.get(code)
  const categories = Array.isArray(row.categories) ? row.categories.filter(Boolean) : []
  const primaryCategory = categories[0] || row.shg_category || matchedMeta?.category || 'traditional-food'

  return {
    id: row.id || code,
    shgCode: code || row.id,
    serialNo: row.registry_serial_no ?? matchedMeta?.serialNo ?? null,
    name: row.name_en || matchedMeta?.name || 'Odisha SHG Group',
    nameOr: row.name_or || '',
    section: row.registry_section || matchedMeta?.section || 'Verified Marketplace SHG',
    sourcePage: row.registry_source_page ?? matchedMeta?.sourcePage ?? null,
    entityType: row.entity_type || row.shg_category || matchedMeta?.entityType || 'Self-Help Group (SHG)',
    district: row.district || matchedMeta?.district || 'Odisha',
    block: row.block || '',
    villageTown: row.village_town || '',
    memberCount: row.member_count || null,
    establishedYear: row.established_year || null,
    category: primaryCategory,
    categories,
    descriptionEn:
      row.description_en ||
      matchedMeta?.descriptionEn ||
      `${row.name_en} operating in ${row.district || 'Odisha'}.`,
    descriptionOr:
      row.description_or ||
      matchedMeta?.descriptionOr ||
      `${row.district || 'ଓଡ଼ିଶା'} ର ପଞ୍ଜୀକୃତ ମହିଳା SHG ଗୋଷ୍ଠୀ।`,
    verificationStatus: row.verification_status || 'approved',
    accountStatus: row.account_status || 'active',
    inDatabase: true,
    source: 'supabase_live',
  }
}

function mapRegistryFallbackItem(item) {
  return {
    id: item.shgCode,
    shgCode: item.shgCode,
    serialNo: item.serialNo,
    name: item.name,
    nameOr: '',
    section: item.section,
    sourcePage: item.sourcePage,
    entityType: item.entityType,
    district: item.district,
    block: item.district === 'Cuttack' ? 'Cuttack Cluster' : '',
    villageTown: '',
    memberCount: null,
    establishedYear: null,
    category: item.category,
    categories: [item.category],
    descriptionEn: item.descriptionEn,
    descriptionOr: item.descriptionOr,
    verificationStatus: 'approved',
    accountStatus: 'active',
    inDatabase: false,
    source: 'registry_catalog',
  }
}

/**
 * Fetches verified SHGs directly from Supabase `public.shgs` and merges with the
 * 126-group official registry catalog so all SHG records remain browsable without PII leaks.
 */
export async function fetchWebsiteShgDirectory() {
  let dbRows = []
  let dbReachable = false

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('shgs')
      .select('*')
      .eq('verification_status', 'approved')
      .eq('account_status', 'active')
      .order('name_en', { ascending: true })

    if (!error && Array.isArray(data)) {
      dbReachable = true
      dbRows = data
    }
  }

  const liveMapped = dbRows.map(mapLiveShgToDirectoryItem)
  const seenCodes = new Set(liveMapped.map((item) => item.shgCode))
  const seenNameDistrict = new Set(
    liveMapped.map((item) => `${normalizeKey(item.name)}::${normalizeKey(item.district)}`)
  )

  const missingFromDb = SHG_REGISTRY_126.filter((reg) => {
    if (seenCodes.has(reg.shgCode)) return false
    const key = `${normalizeKey(reg.name)}::${normalizeKey(reg.district)}`
    return !seenNameDistrict.has(key)
  }).map(mapRegistryFallbackItem)

  const groups = [...liveMapped, ...missingFromDb].sort((a, b) => {
    const pA = a.sourcePage ?? 99
    const pB = b.sourcePage ?? 99
    if (pA !== pB) return pA - pB
    const sA = a.serialNo ?? 99999
    const sB = b.serialNo ?? 99999
    if (sA !== sB) return sA - sB
    return a.name.localeCompare(b.name)
  })

  return {
    groups,
    dbReachable,
    dbCount: liveMapped.length,
    syncedRegistryCount: liveMapped.filter((g) => REGISTRY_BY_CODE.has(g.shgCode)).length,
    registryTotal: SHG_REGISTRY_126.length,
    totalCount: groups.length,
  }
}
