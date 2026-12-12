import { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  FileSpreadsheet,
  MapPin,
  Search,
  SearchX,
  Tag,
  Users,
  X,
} from 'lucide-react'
import { useLanguage } from '../../hooks/useLanguage'
import { fetchWebsiteShgDirectory } from '../../services/shgDirectoryService'

const PAGE_SIZE = 15

/**
 * Searchable, filterable, bilingual directory displaying all 126+ UDYAMINI Odisha SHGs,
 * Producer Groups, and Farmer Producer Companies connected to Supabase `public.shgs`.
 */
export function ShgRegistryDirectorySection() {
  const { language } = useLanguage()
  const isOr = language === 'or'

  const [bundle, setBundle] = useState({
    groups: [],
    dbReachable: false,
    dbCount: 0,
    syncedRegistryCount: 0,
    registryTotal: 126,
    totalCount: 0,
  })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sectionFilter, setSectionFilter] = useState('all')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [showAllRows, setShowAllRows] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState(null)

  useEffect(() => {
    let active = true
    fetchWebsiteShgDirectory()
      .then((res) => {
        if (active && res) setBundle(res)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const districts = useMemo(() => {
    const set = new Set(bundle.groups.map((g) => g.district).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [bundle.groups])

  const entityTypes = useMemo(() => {
    const set = new Set(bundle.groups.map((g) => g.entityType).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [bundle.groups])

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bundle.groups.filter((g) => {
      if (sectionFilter === 'page_1' && g.sourcePage !== 1) return false
      if (sectionFilter === 'page_2' && g.sourcePage !== 2) return false
      if (sectionFilter === 'page_3' && g.sourcePage !== 3) return false
      if (sectionFilter === 'marketplace' && g.sourcePage !== null) return false
      if (districtFilter !== 'all' && g.district !== districtFilter) return false
      if (typeFilter !== 'all' && g.entityType !== typeFilter) return false
      if (!q) return true
      return (
        g.name.toLowerCase().includes(q) ||
        g.shgCode.toLowerCase().includes(q) ||
        g.district.toLowerCase().includes(q) ||
        g.entityType.toLowerCase().includes(q) ||
        String(g.serialNo ?? '').includes(q)
      )
    })
  }, [bundle.groups, search, sectionFilter, districtFilter, typeFilter])

  const totalPages = Math.max(1, Math.ceil(filteredGroups.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleGroups = showAllRows
    ? filteredGroups
    : filteredGroups.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const katakCount = bundle.groups.filter((g) => g.sourcePage === 1).length
  const officeCount = bundle.groups.filter((g) => g.sourcePage === 2 || g.sourcePage === 3).length

  const resetFilters = () => {
    setSearch('')
    setSectionFilter('all')
    setDistrictFilter('all')
    setTypeFilter('all')
    setPage(1)
  }

  return (
    <section
      id="shg-directory"
      data-shg-registry-directory
      className="bg-surface-container-low/65 border-b border-outline-variant/60"
    >
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl space-y-gutter-lg">
        {/* Heading + Live DB Badge */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isOr ? 'ସମ୍ପୂର୍ଣ୍ଣ ଓଡ଼ିଶା SHG ଓ ଉତ୍ପାଦକ ଗୋଷ୍ଠୀ ତାଲିକା' : 'Complete Odisha SHG & Producer Group Registry'}
              </span>
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-on-surface">
              {isOr
                ? 'ସମସ୍ତ ପଞ୍ଜୀକୃତ SHG, PG ଓ ଉତ୍ପାଦକ କମ୍ପାନୀ ସୂଚନା'
                : 'Explore All Registered SHGs, PGs & Producer Collectives'}
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              {isOr
                ? 'କଟକ (ପୃଷ୍ଠା ୧) ଏବଂ ଓଡ଼ିଶା ଅଫିସ୍ ତାଲିକା (ପୃଷ୍ଠା ୨ ଓ ୩) ରୁ ସଂଗୃହୀତ ସମସ୍ତ ୧୨୬ ଗୋଷ୍ଠୀ ସହିତ ବଜାରର ସକ୍ରିୟ SHG ଗୁଡ଼ିକୁ ଖୋଜନ୍ତୁ।'
                : 'Browse, search, and inspect complete information for all 126 groups from the official Katak (Page 1) and Odisha Office List (Pages 2 & 3), alongside active marketplace SHGs.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-primary/35 bg-primary-container/60 text-on-primary-container tabular-nums">
              <Database className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>
                {isOr
                  ? `Supabase ରେ ସକ୍ରିୟ: ${bundle.dbCount}`
                  : `Live in Supabase: ${bundle.dbCount}`}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-outline-variant bg-surface text-on-surface tabular-nums">
              <Building2 className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
              <span>
                {isOr ? `ମୋଟ ଗୋଷ୍ଠୀ: ${bundle.totalCount}` : `Total Directory: ${bundle.totalCount}`}
              </span>
            </span>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          <div className="rounded-xl border border-outline-variant bg-surface p-4 space-y-1">
            <p className="text-xs font-medium text-on-surface-variant">
              {isOr ? 'ମୋଟ ତାଲିକାଭୁକ୍ତ ଗୋଷ୍ଠୀ' : 'Total Listed Groups'}
            </p>
            <p className="font-display font-bold text-2xl text-primary tabular-nums">
              {bundle.totalCount}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 space-y-1">
            <p className="text-xs font-medium text-on-surface-variant">
              {isOr ? 'କଟକ ତାଲିକା (ପୃଷ୍ଠା ୧)' : 'Katak Section (Page 1)'}
            </p>
            <p className="font-display font-bold text-2xl text-on-surface tabular-nums">
              {katakCount}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 space-y-1">
            <p className="text-xs font-medium text-on-surface-variant">
              {isOr ? 'ଅଫିସ୍ ତାଲିକା (ପୃଷ୍ଠା ୨–୩)' : 'Office List (Pages 2–3)'}
            </p>
            <p className="font-display font-bold text-2xl text-on-surface tabular-nums">
              {officeCount}
            </p>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface p-4 space-y-1">
            <p className="text-xs font-medium text-on-surface-variant">
              {isOr ? 'ଜିଲ୍ଲା / କ୍ଲଷ୍ଟର ସଂଖ୍ୟା' : 'Districts & Clusters'}
            </p>
            <p className="font-display font-bold text-2xl text-secondary tabular-nums">
              {districts.length}
            </p>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="rounded-2xl border border-outline-variant bg-surface p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder={
                  isOr
                    ? 'SHG ନାମ, କ୍ରମିକ ନଂ କିମ୍ବା ଜିଲ୍ଲା ଖୋଜନ୍ତୁ...'
                    : 'Search group name, Serial No., SHG-REG code, or district...'
                }
                className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={sectionFilter}
                onChange={(e) => {
                  setSectionFilter(e.target.value)
                  setPage(1)
                }}
                aria-label={isOr ? 'ତାଲିକା ବିଭାଗ' : 'Registry Section'}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="all">{isOr ? 'ସମସ୍ତ ବିଭାଗ' : 'All Sections'}</option>
                <option value="page_1">{isOr ? 'କଟକ (ପୃଷ୍ଠା ୧)' : 'Katak (Page 1)'}</option>
                <option value="page_2">{isOr ? 'ଅଫିସ୍ ତାଲିକା (ପୃଷ୍ଠା ୨)' : 'Office List (Page 2)'}</option>
                <option value="page_3">{isOr ? 'ଅଫିସ୍ ତାଲିକା (ପୃଷ୍ଠା ୩)' : 'Office List (Page 3)'}</option>
                <option value="marketplace">{isOr ? 'ବଜାର SHG' : 'Marketplace SHGs'}</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={districtFilter}
                onChange={(e) => {
                  setDistrictFilter(e.target.value)
                  setPage(1)
                }}
                aria-label={isOr ? 'ଜିଲ୍ଲା' : 'District'}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="all">{isOr ? 'ସମସ୍ତ ଜିଲ୍ଲା' : 'All Districts'}</option>
                {districts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value)
                  setPage(1)
                }}
                aria-label={isOr ? 'ଗୋଷ୍ଠୀ ପ୍ରକାର' : 'Entity Type'}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-sm text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="all">{isOr ? 'ସମସ୍ତ ଗୋଷ୍ଠୀ ପ୍ରକାର' : 'All Group Types'}</option>
                {entityTypes.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
            <span>
              {isOr
                ? `${filteredGroups.length} ଟି ଗୋଷ୍ଠୀ ଦେଖାଯାଉଛି`
                : `Showing ${filteredGroups.length} of ${bundle.totalCount} registered groups`}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAllRows((prev) => !prev)}
                className="px-3 py-1 rounded-full border border-outline-variant bg-surface-container-low font-semibold text-primary hover:bg-primary-container/40 cursor-pointer"
              >
                {showAllRows
                  ? isOr
                    ? 'ପୃଷ୍ଠା ଅନୁଯାୟୀ ଦେଖନ୍ତୁ'
                    : 'Paginate (15/page)'
                  : isOr
                    ? `ସମସ୍ତ ${filteredGroups.length} ଦେଖନ୍ତୁ`
                    : `View All (${filteredGroups.length})`}
              </button>
              {search || sectionFilter !== 'all' || districtFilter !== 'all' || typeFilter !== 'all' ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-3 py-1 rounded-full border border-outline-variant bg-surface-container-low font-semibold text-secondary hover:bg-secondary-container/40 cursor-pointer"
                >
                  {isOr ? 'ଫିଲ୍ଟର ସଫା କରନ୍ତୁ' : 'Clear Filters'}
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Directory Table */}
        {loading ? (
          <div className="rounded-2xl border border-outline-variant bg-surface p-8 text-center text-sm text-on-surface-variant">
            {isOr ? 'SHG ତାଲିକା ଲୋଡ୍ ହେଉଛି...' : 'Loading SHG directory...'}
          </div>
        ) : visibleGroups.length === 0 ? (
          <div className="rounded-2xl border border-outline-variant bg-surface p-8 text-center space-y-2">
            <SearchX className="w-7 h-7 text-on-surface-variant mx-auto" aria-hidden="true" />
            <p className="font-title font-semibold text-base text-on-surface">
              {isOr ? 'କୌଣସି SHG ଗୋଷ୍ଠୀ ମିଳିଲା ନାହିଁ' : 'No matching SHG groups found'}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer"
            >
              {isOr ? 'ସମସ୍ତ ଦେଖାନ୍ତୁ' : 'Show All Groups'}
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-outline-variant bg-surface overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-surface-container-low border-b border-outline-variant text-xs uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th className="py-3 px-4 font-semibold"># / Serial</th>
                    <th className="py-3 px-4 font-semibold">{isOr ? 'ଗୋଷ୍ଠୀ ନାମ' : 'Group Name'}</th>
                    <th className="py-3 px-4 font-semibold">{isOr ? 'ପ୍ରକାର' : 'Type'}</th>
                    <th className="py-3 px-4 font-semibold">{isOr ? 'ଜିଲ୍ଲା' : 'District'}</th>
                    <th className="py-3 px-4 font-semibold">{isOr ? 'ବିଭାଗ / ପୃଷ୍ଠା' : 'Section / Page'}</th>
                    <th className="py-3 px-4 font-semibold">{isOr ? 'ସ୍ଥିତି' : 'Record'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/60">
                  {visibleGroups.map((group) => (
                    <tr
                      key={group.id}
                      onClick={() => setSelectedGroup(group)}
                      className="hover:bg-surface-container-low/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-primary">
                          {group.serialNo !== null ? `#${group.serialNo}` : '—'}
                        </span>
                        <span className="block text-[11px] text-on-surface-variant">
                          {group.shgCode}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-on-surface">
                        {group.name}
                      </td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant">
                        {group.entityType}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface">
                          <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" aria-hidden="true" />
                          <span>{group.district}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-on-surface-variant">
                        <span>{group.section}</span>
                        {group.sourcePage ? (
                          <span className="ml-1.5 inline-block px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant text-[10px] font-semibold tabular-nums">
                            P{group.sourcePage}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {group.inDatabase ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            <span>Supabase DB</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tertiary-container/60 text-on-tertiary-container text-[11px] font-semibold">
                            <span>Registry</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!showAllRows && totalPages > 1 ? (
              <div className="px-4 py-3 border-t border-outline-variant flex items-center justify-between gap-3 text-xs text-on-surface-variant bg-surface-container-low/50">
                <span className="tabular-nums">
                  {isOr ? `ପୃଷ୍ଠା ${safePage} / ${totalPages}` : `Page ${safePage} of ${totalPages}`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface disabled:opacity-45 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isOr ? 'ପୂର୍ବ' : 'Prev'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface disabled:opacity-45 cursor-pointer"
                  >
                    <span>{isOr ? 'ପରବର୍ତ୍ତୀ' : 'Next'}</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Group Detail Modal */}
      {selectedGroup ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shg-detail-modal-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedGroup(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-outline-variant bg-surface p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{selectedGroup.shgCode}</span>
                  {selectedGroup.serialNo !== null ? ` • Serial #${selectedGroup.serialNo}` : ''}
                </span>
                <h3
                  id="shg-detail-modal-title"
                  className="font-headline font-bold text-xl text-on-surface"
                >
                  {selectedGroup.name}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedGroup(null)}
                className="p-1.5 rounded-lg hover:bg-surface-container-low text-on-surface-variant cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs sm:text-sm bg-surface-container-low rounded-xl p-4 border border-outline-variant">
              <div>
                <dt className="text-on-surface-variant text-xs">{isOr ? 'ପ୍ରକାର' : 'Entity Type'}</dt>
                <dd className="font-semibold text-on-surface">{selectedGroup.entityType}</dd>
              </div>
              <div>
                <dt className="text-on-surface-variant text-xs">{isOr ? 'ଜିଲ୍ଲା' : 'District'}</dt>
                <dd className="font-semibold text-on-surface">{selectedGroup.district}</dd>
              </div>
              <div>
                <dt className="text-on-surface-variant text-xs">{isOr ? 'ତାଲିକା ବିଭାଗ' : 'Registry Section'}</dt>
                <dd className="font-semibold text-on-surface">{selectedGroup.section}</dd>
              </div>
              <div>
                <dt className="text-on-surface-variant text-xs">{isOr ? 'ମୂଳ ପୃଷ୍ଠା' : 'Source Page'}</dt>
                <dd className="font-semibold text-on-surface">
                  {selectedGroup.sourcePage ? `Page ${selectedGroup.sourcePage}` : 'Marketplace DB'}
                </dd>
              </div>
              {selectedGroup.memberCount ? (
                <div>
                  <dt className="text-on-surface-variant text-xs">{isOr ? 'ସଦସ୍ୟା' : 'Members'}</dt>
                  <dd className="font-semibold text-on-surface inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                    <span>{selectedGroup.memberCount}</span>
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-on-surface-variant text-xs">{isOr ? 'ଡାଟା ସ୍ରୋତ' : 'Storage Source'}</dt>
                <dd className="font-semibold text-primary">
                  {selectedGroup.inDatabase ? 'Supabase public.shgs' : 'Registry Catalog (SQL Ready)'}
                </dd>
              </div>
            </dl>

            <p className="text-sm text-on-surface-variant leading-relaxed">
              {isOr ? selectedGroup.descriptionOr : selectedGroup.descriptionEn}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  )
}
