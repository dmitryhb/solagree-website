import { useHostRuntime } from '~/composables/useHostRuntime'
import { resolveCaseQualifierHostConfig, resolveCaseQualifierResultViewForHost } from '~/utils/case-qualifier-host'
import type {
  CaseQualifierCompletedEvent,
  CaseQualifierCriterionId,
  CaseQualifierCriterionToggledEvent,
  CaseQualifierCtaClickedEvent,
  CaseQualifierHostConfigInput,
  CaseQualifierHostEvent,
  CaseQualifierOutcomeChangedEvent,
  CaseQualifierResetEvent,
  CaseQualifierResultCta,
  CaseQualifierStartedEvent
} from '~/types/case-qualifier'

interface UseCaseQualifierHostOptions {
  hostConfig?: MaybeRefOrGetter<CaseQualifierHostConfigInput | undefined>
  onEvent?: (event: CaseQualifierHostEvent) => void
}

/** Connects the PII-free qualifier session to host events, GA, CTA overrides, and iframe messaging. */
export const useCaseQualifierHost = (
  caseQualifierSession: ReturnType<typeof useCaseQualifierSession>,
  options: UseCaseQualifierHostOptions = {}
) => {
  const { trackEvent } = useGoogleAnalytics()
  const hasTrackedCaseQualifierStart = ref(false)
  const hasTrackedCompletion = ref(false)
  const {
    hostConfig,
    shouldEmitEvents,
    dispatchEvent,
    buildEventContext,
    buildAnalyticsContext,
    capture
  } = useHostRuntime({
    namespace: 'solagreeCaseQualifier',
    sessionIdPrefix: 'case-qualifier',
    resolveConfig: resolveCaseQualifierHostConfig,
    instrument: 'qualifier',
    eventKeys: { mode: 'case_qualifier_mode', sessionId: 'case_qualifier_session_id' },
    hostOptions: options
  })
  onMounted(() => capture.restore(caseQualifierSession.selectedCriterionIds.value.length > 0))
  const resolvedResultView = computed(() => {
    const result = caseQualifierSession.resultView.value
    return result ? resolveCaseQualifierResultViewForHost(result, hostConfig.value) : null
  })

  const trackStarted = (): void => {
    if (hasTrackedCaseQualifierStart.value) {
      return
    }

    hasTrackedCaseQualifierStart.value = true

    if (shouldEmitEvents()) {
      const event: CaseQualifierStartedEvent = {
        type: 'started',
        ...buildEventContext()
      }
      dispatchEvent(event)
    }

    if (hostConfig.value.analytics.enabled) {
      trackEvent('case_qualifier_started', buildAnalyticsContext())
    }
  }

  const trackCriterionToggled = (): void => {
    if (shouldEmitEvents()) {
      const event: CaseQualifierCriterionToggledEvent = {
        type: 'criterion_toggled',
        ...buildEventContext()
      }
      dispatchEvent(event)
    }

    if (hostConfig.value.analytics.enabled) {
      trackEvent('case_qualifier_criterion_toggled', buildAnalyticsContext())
    }
  }

  const trackCompleted = (): void => {
    const outcome = caseQualifierSession.outcome.value

    if (!outcome || hasTrackedCompletion.value) {
      return
    }

    hasTrackedCompletion.value = true

    if (shouldEmitEvents()) {
      const event: CaseQualifierCompletedEvent = {
        type: 'completed',
        outcome,
        ...buildEventContext()
      }
      dispatchEvent(event)
    }

    if (hostConfig.value.analytics.enabled) {
      trackEvent('case_qualifier_completed', {
        outcome,
        ...buildAnalyticsContext()
      })
    }
  }

  const trackOutcomeChanged = (): void => {
    const outcome = caseQualifierSession.outcome.value

    if (!outcome) {
      return
    }

    if (shouldEmitEvents()) {
      const event: CaseQualifierOutcomeChangedEvent = {
        type: 'outcome_changed',
        outcome,
        ...buildEventContext()
      }
      dispatchEvent(event)
    }

    if (hostConfig.value.analytics.enabled) {
      trackEvent('case_qualifier_outcome_changed', {
        outcome,
        ...buildAnalyticsContext()
      })
    }
  }

  const handleCriterionChange = (
    criterionId: CaseQualifierCriterionId,
    selected: boolean
  ): void => {
    const previousOutcome = caseQualifierSession.outcome.value
    const previousSelection = caseQualifierSession.isSelected(criterionId)

    caseQualifierSession.setCriterionSelected(criterionId, selected)
    if (previousSelection !== caseQualifierSession.isSelected(criterionId)) {
      capture.mutate()
      if (caseQualifierSession.outcome.value) capture.result(caseQualifierSession.outcome.value)
    }
    trackStarted()
    trackCriterionToggled()
    trackCompleted()

    if (caseQualifierSession.outcome.value !== previousOutcome) {
      trackOutcomeChanged()
    }
  }

  const handleReset = (): void => {
    caseQualifierSession.reset()
    capture.reset()
    hasTrackedCaseQualifierStart.value = false
    hasTrackedCompletion.value = false

    if (shouldEmitEvents()) {
      const event: CaseQualifierResetEvent = {
        type: 'reset',
        ...buildEventContext()
      }
      dispatchEvent(event)
    }

    if (hostConfig.value.analytics.enabled) {
      trackEvent('case_qualifier_reset', buildAnalyticsContext())
    }
  }

  const handleResultCtaClick = (cta: CaseQualifierResultCta): void => {
    const outcome = caseQualifierSession.outcome.value

    if (!outcome) {
      return
    }

    capture.cta(outcome)
    if (shouldEmitEvents()) {
      const event: CaseQualifierCtaClickedEvent = {
        type: 'cta_clicked',
        actionId: cta.actionId,
        ctaTrackingId: cta.trackingId,
        outcome,
        ...buildEventContext()
      }
      dispatchEvent(event)
    }

    if (hostConfig.value.analytics.enabled) {
      trackEvent('case_qualifier_cta_clicked', {
        action_id: cta.actionId,
        cta_tracking_id: cta.trackingId,
        outcome,
        ...buildAnalyticsContext()
      })
    }
  }

  return {
    hostConfig,
    resolvedResultView,
    handleCriterionChange,
    handleReset,
    handleResultCtaClick
  }
}
