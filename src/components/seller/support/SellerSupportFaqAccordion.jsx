import { useState } from 'react'
import { ArrowRight, ChevronDown, SearchX, ThumbsDown, ThumbsUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SELLER_SUPPORT_FAQS, SUPPORT_CATEGORIES } from '../../../data/sellerSupportData'
import { useLanguage } from '../../../hooks/useLanguage'

/**
 * Searchable, category-grouped FAQ accordion with helpful Yes/No feedback
 * and deep links to existing Seller Portal routes.
 */
export function SellerSupportFaqAccordion({ searchQuery, selectedCategory, onResetFilter }) {
  const { t } = useLanguage()
  const [openFaqIds, setOpenFaqIds] = useState({})
  const [helpfulVotes, setHelpfulVotes] = useState({})

  const query = searchQuery.trim().toLowerCase()

  const matchingFaqs = SELLER_SUPPORT_FAQS.filter((faq) => {
    if (selectedCategory !== 'all' && faq.category !== selectedCategory) return false
    if (!query) return true
    const qText = t(faq.questionKey).toLowerCase()
    const aText = t(faq.answerKey).toLowerCase()
    return qText.includes(query) || aText.includes(query)
  })

  const groupedCategories = SUPPORT_CATEGORIES.filter((cat) =>
    matchingFaqs.some((faq) => faq.category === cat.id)
  )

  const toggleItem = (faqId) => {
    setOpenFaqIds((prev) => ({ ...prev, [faqId]: !prev[faqId] }))
  }

  const voteHelpful = (faqId, vote) => {
    setHelpfulVotes((prev) => ({ ...prev, [faqId]: vote }))
  }

  if (matchingFaqs.length === 0) {
    return (
      <section
        data-ssup-faq-empty
        className="bg-surface border border-outline-variant rounded-2xl p-gutter-xl text-center flex flex-col items-center gap-3"
      >
        <span className="w-12 h-12 rounded-2xl bg-surface-container text-on-surface-variant inline-flex items-center justify-center">
          <SearchX className="w-6 h-6" aria-hidden="true" />
        </span>
        <h3 className="font-title font-semibold text-lg text-on-surface">
          {t('ssup_faq_empty_title')}
        </h3>
        <p className="text-sm text-on-surface-variant max-w-md">{t('ssup_faq_empty_desc')}</p>
        <button
          type="button"
          onClick={onResetFilter}
          data-ssup-faq-reset
          className="px-4 py-2 rounded-lg border border-primary text-primary hover:bg-surface-container text-sm font-semibold cursor-pointer"
        >
          {t('ssup_faq_reset_btn')}
        </button>
      </section>
    )
  }

  return (
    <div data-ssup-faq-list className="space-y-5">
      {groupedCategories.map((cat) => {
        const items = matchingFaqs.filter((f) => f.category === cat.id)
        return (
          <section
            key={cat.id}
            data-ssup-faq-group={cat.id}
            className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm"
          >
            <div className="px-5 py-3 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-2">
              <h3 className="font-title font-semibold text-base text-on-surface">{t(cat.labelKey)}</h3>
              <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                {items.length} {t('ssup_faq_count_suffix')}
              </span>
            </div>

            <div className="divide-y divide-outline-variant">
              {items.map((faq) => {
                const isOpen = Boolean(openFaqIds[faq.id])
                const vote = helpfulVotes[faq.id] || ''
                return (
                  <div key={faq.id} data-ssup-faq-item={faq.id} className="px-5 py-3.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleItem(faq.id)}
                      data-ssup-faq-toggle={faq.id}
                      className="w-full flex items-center justify-between gap-3 text-left cursor-pointer group"
                    >
                      <span className="font-title font-semibold text-sm sm:text-base text-on-surface group-hover:text-primary transition-colors">
                        {t(faq.questionKey)}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-primary shrink-0 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {isOpen ? (
                      <div
                        data-ssup-faq-answer={faq.id}
                        className="mt-3 pt-3 border-t border-outline-variant/60 space-y-3 text-sm text-on-surface-variant leading-relaxed"
                      >
                        <p>{t(faq.answerKey)}</p>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          {faq.actionTo ? (
                            <Link
                              to={faq.actionTo}
                              data-ssup-faq-link={faq.id}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                            >
                              <span>{t(faq.actionLabelKey)}</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          ) : (
                            <span />
                          )}

                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-on-surface-variant">{t('ssup_helpful_prompt')}</span>
                            <button
                              type="button"
                              onClick={() => voteHelpful(faq.id, 'yes')}
                              data-ssup-helpful-yes={faq.id}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                                vote === 'yes'
                                  ? 'bg-primary text-on-primary border-primary'
                                  : 'bg-surface-container-low border-outline-variant text-on-surface hover:border-primary'
                              }`}
                            >
                              <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                              <span>{t('ssup_helpful_yes')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => voteHelpful(faq.id, 'no')}
                              data-ssup-helpful-no={faq.id}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer ${
                                vote === 'no'
                                  ? 'bg-secondary text-on-secondary border-secondary'
                                  : 'bg-surface-container-low border-outline-variant text-on-surface hover:border-secondary'
                              }`}
                            >
                              <ThumbsDown className="w-3 h-3" aria-hidden="true" />
                              <span>{t('ssup_helpful_no')}</span>
                            </button>
                            {vote ? (
                              <span
                                data-ssup-helpful-ack={faq.id}
                                className="text-[11px] font-medium text-primary"
                              >
                                {t('ssup_helpful_thanks')}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
