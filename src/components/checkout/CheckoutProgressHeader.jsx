import { Check, ChevronRight, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Shared 3-stage Checkout progress header aligned with Stitch checkout flows.
 */
export function CheckoutProgressHeader({ activeStep, title, subtitle, badgeText }) {
  const { t } = useLanguage()

  const steps = [
    { step: 1, label: t('chk_step_details'), to: '/checkout' },
    { step: 2, label: t('chk_step_payment'), to: '/checkout/payment' },
    { step: 3, label: t('chk_step_confirm'), to: '/checkout/confirmation' },
  ]

  return (
    <section className="bg-surface border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg pt-gutter-lg pb-gutter-md flex flex-col gap-gutter-sm">
        <nav aria-label="Checkout progress">
          <ol className="flex flex-wrap items-center gap-2 sm:gap-3">
            {steps.map((item, idx) => {
              const isCompleted = activeStep > item.step
              const isCurrent = activeStep === item.step
              const isClickableStep = item.step === 1 && activeStep === 2

              const badge = (
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-label text-label-sm tabular-nums ${
                    isCurrent
                      ? 'bg-primary text-on-primary'
                      : isCompleted
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-surface-container-highest text-on-surface-variant'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.step}
                </span>
              )

              const content = (
                <span
                  className={`inline-flex items-center gap-2 font-label text-label-lg ${
                    isCurrent || isCompleted ? 'text-primary font-semibold' : 'text-on-surface-variant'
                  }`}
                >
                  {badge}
                  <span>{item.label}</span>
                </span>
              )

              return (
                <li key={item.step} className="inline-flex items-center gap-2 sm:gap-3">
                  {isClickableStep ? (
                    <Link to={item.to} className="hover:underline">
                      {content}
                    </Link>
                  ) : (
                    content
                  )}
                  {idx < steps.length - 1 ? (
                    <ChevronRight className="w-4 h-4 text-outline shrink-0" aria-hidden="true" />
                  ) : null}
                </li>
              )
            })}
          </ol>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
          <div className="flex flex-col gap-1 max-w-2xl">
            <h1 className="font-display font-bold text-4xl sm:text-5xl text-on-surface leading-tight">
              {title}
            </h1>
            <p className="font-body text-base sm:text-lg text-on-surface-variant">{subtitle}</p>
          </div>

          {badgeText ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-tertiary-container border border-mustard/60 text-on-tertiary-container text-xs font-semibold">
              <Info className="w-3.5 h-3.5 shrink-0" />
              {badgeText}
            </span>
          ) : null}
        </div>
      </div>
    </section>
  )
}
