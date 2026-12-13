import type { useHostRuntime } from '~/composables/useHostRuntime'
import type { useQuizSession } from '~/composables/useQuizSession'
import { solagreeQuizQuestionMap } from '~/data/quiz-schema'
import type {
  QuizCtaClickedEvent,
  QuizHostConfigInput,
  QuizHostEvent,
  QuizHostRuntimeConfig,
  QuizPublicQuestionId,
  QuizQuestionAnsweredEvent,
  QuizQuestionId,
  QuizQuestionViewedEvent,
  QuizResetEvent,
  QuizResultCta,
  QuizSessionPhase
} from '~/types/quiz'

type QuizHostRuntime = ReturnType<typeof useHostRuntime<QuizHostConfigInput, QuizHostRuntimeConfig, QuizHostEvent>>

const isPublicQuestion = (questionId: QuizQuestionId): questionId is QuizPublicQuestionId =>
  !('isVisible' in solagreeQuizQuestionMap[questionId])

/** Tracks quiz host events, Google Analytics, and daily attempt capture. */
export const useQuizHostAnalytics = (
  quizSession: ReturnType<typeof useQuizSession>,
  runtime: QuizHostRuntime
) => {
  const { trackEvent } = useGoogleAnalytics()
  const { hostConfig, shouldEmitEvents, dispatchEvent, buildEventContext, buildAnalyticsContext, capture } = runtime
  const hasTrackedQuizStart = ref(false)
  const hasTrackedCompletion = ref(false)
  let lastPublicQuestionId: QuizPublicQuestionId | undefined

  onMounted(() => capture.restore(quizSession.didRestorePersistedState.value, quizSession.hasCompletedAttempt.value))

  const trackQuizStarted = () => {
    if (!hostConfig.value.analytics.enabled || hasTrackedQuizStart.value) {
      return
    }

    hasTrackedQuizStart.value = true
    trackEvent('quiz_started', buildAnalyticsContext())
  }

  const trackQuestionViewed = (questionId: QuizQuestionId) => {
    if (!isPublicQuestion(questionId) || questionId === lastPublicQuestionId || !shouldEmitEvents()) {
      return
    }

    lastPublicQuestionId = questionId
    const event: QuizQuestionViewedEvent = {
      type: 'question_viewed',
      questionId,
      ...buildEventContext()
    }

    dispatchEvent(event)
  }

  const trackQuestionAnswered = (questionId: QuizPublicQuestionId) => {
    if (!shouldEmitEvents()) {
      return
    }

    lastPublicQuestionId = questionId
    const event: QuizQuestionAnsweredEvent = {
      type: 'question_answered',
      questionId,
      ...buildEventContext()
    }

    dispatchEvent(event)
  }

  const trackAnswer = (questionId: QuizQuestionId, changed: boolean) => {
    if (!isPublicQuestion(questionId)) return
    if (changed) capture.mutate()

    if (quizSession.answers.value[questionId] !== undefined) {
      trackQuizStarted()
      trackQuestionAnswered(questionId)
    }
  }

  const trackProgress = (previousPhase: QuizSessionPhase) => {
    if (previousPhase !== 'question') return

    const reachedResult = quizSession.phase.value === 'result'
    const fromQuestionId = lastPublicQuestionId
    const toQuestionId = reachedResult ? 'result' : quizSession.currentQuestionId.value
    if (reachedResult) {
      lastPublicQuestionId = undefined
      const evaluation = quizSession.evaluation.value
      capture.result(evaluation.kind === 'resolved' ? evaluation.outcome : 'open-policy')
    }

    // Report advances between public milestones after any optional steps have finished.
    if (
      !fromQuestionId || fromQuestionId === toQuestionId
      || (toQuestionId !== 'result' && !isPublicQuestion(toQuestionId)) || !shouldEmitEvents()
    ) return

    dispatchEvent({
      type: 'progressed',
      fromQuestionId,
      toQuestionId,
      ...buildEventContext()
    })
  }

  const trackReset = () => {
    capture.reset()
    lastPublicQuestionId = undefined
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
      ...buildEventContext()
    })

    if (hostConfig.value.analytics.enabled) {
      trackEvent('quiz_completed', {
        outcome: evaluation.kind === 'resolved' ? evaluation.outcome : 'open-policy',
        policy_id: evaluation.kind === 'open-policy' ? evaluation.policyId : undefined,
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
