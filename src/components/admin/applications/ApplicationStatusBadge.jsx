import { useLanguage } from '../../../hooks/useLanguage'
import { APPLICATION_DATA_SOURCE, APPLICATION_STATUS } from '../../../services/adminApplicationsService'

const STATUS_BADGE_MAP = {
  [APPLICATION_STATUS.PENDING]:
    'bg-tertiary-container text-on-tertiary-container border border-mustard/60',
  [APPLICATION_STATUS.UNDER_REVIEW]:
    'bg-surface-container text-primary border border-primary/30',
  [APPLICATION_STATUS.APPROVED]:
    'bg-primary-container text-on-primary-container border border-primary/35',
  [APPLICATION_STATUS.REJECTED]:
    'bg-secondary-container text-error border border-error/35',
  [APPLICATION_STATUS.CORRECTION_REQUESTED]:
    'bg-secondary-container/70 text-secondary border border-secondary/40',
}

export function ApplicationStatusBadge({ status }) {
  const { t } = useLanguage()
  const key = status || APPLICATION_STATUS.PENDING
  return (
    <span
      data-adma-status-badge={key}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
        STATUS_BADGE_MAP[key] || STATUS_BADGE_MAP[APPLICATION_STATUS.PENDING]
      }`}
    >
      {t(`adma_st_${key}`)}
    </span>
  )
}

export function DataSourceBadge({ dataSource }) {
  const { t } = useLanguage()
  if (dataSource === APPLICATION_DATA_SOURCE.ILLUSTRATIVE_DEMO) {
    return (
      <span
        data-adma-source-badge="demo"
        className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container border border-mustard/70 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
      >
        {t('adma_src_demo_tag')}
      </span>
    )
  }
  if (dataSource === APPLICATION_DATA_SOURCE.LOCAL_PROTOTYPE) {
    return (
      <span
        data-adma-source-badge="local"
        className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-container text-primary border border-primary/30 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
      >
        {t('adma_src_local_tag')}
      </span>
    )
  }
  return (
    <span
      data-adma-source-badge="live"
      className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant border border-outline-variant text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
    >
      {t('adma_src_live_tag')}
    </span>
  )
}
