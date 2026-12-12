import type { useHostRuntime } from '~/composables/useHostRuntime'
import type { useQuizSession } from '~/composables/useQuizSession'
import type {
  QuizCtaClickedEvent,
  QuizHostConfigInput,
  QuizHostEvent,
  QuizHostRuntimeConfig,
  QuizQuestionAnsweredEvent,
  QuizQuestionId,
  QuizQuestionViewedEvent,
  QuizResetEvent,
  QuizResultCta,
  QuizSessionPhase
} from '~/types/quiz'

type QuizHostRuntime = ReturnType<typeof useHostRuntime<QuizHostConfigInput, QuizHostRuntimeConfig, QuizHostEvent>>

/** Tracks quiz host events, Google Analytics, and daily attempt capture. */
export const useQuizHostAnalytics = (
  quizSession: ReturnType<typeof useQuizSession>,
  runtime: QuizHostRuntime
) => {
  const { trackEvent } = useGoogleAnalytics()
  const { hostConfig, shouldEmitEvents, dispatchEvent, buildEventContext, buildAnalyticsContext, capture } = runtime
  const hasTrackedQuizStart = ref(false)
  const hasTrackedCompletion = ref(false)

  onMounted(() => capture.restore(quizSession.didRestorePersistedState.value, quizSession.hasCompletedAttempt.value))

  const trackQuizStarted = (questionId: QuizQuestionId) => {
    if (!hostConfig.value.analytics.enabled || hasTrackedQuizStart.value) {
      return
    }

    hasTrackedQuizStart.value = true
    trackEvent('quiz_started', {
      question_id: questionId,
      ...buildAnalyticsContext()
    })
  }

  const trackQuestionViewed = (questionId: QuizQuestionId, progress: number) => {
    if (!shouldEmitEvents()) {
      return
    }

    const event: QuizQuestionViewedEvent = {
      type: 'question_viewed',
      questionId,
      progress,
      ...buildEventContext()
    }

    dispatchEvent(event)
  }

  const trackQuestionAnswered = (questionId: QuizQuestionId, value: QuizQuestionAnsweredEvent['value']) => {
    if (!shouldEmitEvents()) {
      return
    }

    const event: QuizQuestionAnsweredEvent = {
      type: 'question_answered',
      questionId,
      value,
      progress: quizSession.progressValue.value,
      ...buildEventContext()
    }

    dispatchEvent(event)
  }

  const getTrackedAnswerValue = (questionId: QuizQuestionId): QuizQuestionAnsweredEvent['value'] | undefined => {
    const value = quizSession.answers.value[questionId]

    if (value === undefined) {
      return undefined
    }

    return Array.isArray(value)
      ? [...value] as QuizQuestionAnsweredEvent['value']
      : value as QuizQuestionAnsweredEvent['value']
  }

  const trackAnswer = (questionId: QuizQuestionId, changed: boolean) => {
    if (changed) capture.mutate()

    const nextValue = getTrackedAnswerValue(questionId)
    if (nextValue !== undefined) {
      trackQuizStarted(questionId)
      trackQuestionAnswered(questionId, nextValue)
    }
  }

  const trackProgress = (fromQuestionId: QuizQuestionId, previousPhase: QuizSessionPhase) => {
    if (previousPhase === 'question' && quizSession.phase.value === 'result') {
      const evaluation = quizSession.evaluation.value
      capture.result(evaluation.kind === 'resolved' ? evaluation.outcome : 'open-policy')
    }

    if (!shouldEmitEvents() || previousPhase !== 'question') {
      return
    }

    dispatchEvent({
      type: 'progressed',
      fromQuestionId,
      toQuestionId: quizSession.phase.value === 'result' ? 'result' : quizSession.currentQuestionId.value,
      progress: quizSession.progressValue.value,
      ...buildEventContext()
    })
  }

  const trackReset = () => {
    capture.reset()
    hasTrackedQuizStart.value = false
    hasTrackedCompletion.value = false

    if (shouldEmitEvents()) {
      const event: QuizResetEvent = {
        type: 'reset',
        ...buildEventContext()
      }

      dispatchEvent(event)
    }

    if (hostConfig.value.analytics.enabled) {
      trackEvent('quiz_reset', buildAnalyticsContext())
    }
  }

  const handleResultCtaClick = (cta: QuizResultCta) => {
    const evaluation = quizSession.evaluation.value
    const outcome = evaluation.kind === 'resolved' ? evaluation.outcome : 'open-policy'
    const policyId = evaluation.kind === 'open-policy' ? evaluation.policyId : undefined
    capture.cta(outcome)

    if (shouldEmitEvents()) {
      const event: QuizCtaClickedEvent = {
        type: 'cta_clicked',
        actionId: cta.actionId,
        href: cta.href,
        ctaTrackingId: cta.trackingId,
        outcome,
        policyId,
        ...buildEventContext()
      }

      dispatchEvent(event)
    }

    if (hostConfig.value.analytics.enabled) {
      trackEvent('quiz_cta_clicked', {
        action_id: cta.actionId,
        cta_tracking_id: cta.trackingId,
        outcome,
        policy_id: policyId,
        ...buildAnalyticsContext()
      })
    }
  }

  const trackCompleted = () => {
    const evaluation = quizSession.evaluation.value
    hasTrackedCompletion.value = true
    quizSession.markAttemptCompleted()
    dispatchEvent({
      type: 'completed',
      outcome: evaluation.kind === 'resolved' ? evaluation.outcome : 'open-policy',
      policyId: evaluation.kind === 'open-policy' ? evaluation.policyId : undefined,
      tags: evaluation.metadata.tags,
      progress: quizSession.progressValue.value,
      ...buildEventContext()
    })

    if (hostConfig.value.analytics.enabled) {
      trackEvent('quiz_completed', {
        outcome: evaluation.kind === 'resolved' ? evaluation.outcome : 'open-policy',
        policy_id: evaluation.kind === 'open-policy' ? evaluation.policyId : undefined,
        progress: quizSession.progressValue.value,
        tag_ids: evaluation.metadata.tags.join(','),
        ...buildAnalyticsContext()
      })
    }
  }

  return {
    hasTrackedCompletion,
    trackQuestionViewed,
    trackAnswer,
    trackProgress,
    trackReset,
    handleResultCtaClick,
    trackCompleted
  }
}
