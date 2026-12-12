import type { useQuizHostAnalytics } from '~/composables/useQuizHostAnalytics'
import type { useQuizSession } from '~/composables/useQuizSession'

/** Tracks question views and completions across the quiz session's restore and live transitions. */
export const useQuizLifecycleTracking = (
  quizSession: ReturnType<typeof useQuizSession>,
  shouldEmitEvents: () => boolean,
  { hasTrackedCompletion, trackQuestionViewed, trackCompleted }: Pick<
    ReturnType<typeof useQuizHostAnalytics>,
    'hasTrackedCompletion' | 'trackQuestionViewed' | 'trackCompleted'
  >
) => {
  watch(
    [
      () => quizSession.currentQuestionId.value,
      () => quizSession.phase.value,
      () => quizSession.hasRestoredPersistedState.value
    ] as const,
    ([questionId, phase, hasRestoredPersistedState], previousState) => {
      const previouslyRestoredPersistedState = previousState?.[2] ?? false

      if (!hasRestoredPersistedState || phase !== 'question') {
        return
      }

      if (!previouslyRestoredPersistedState && quizSession.didRestorePersistedState.value) {
        return
      }

      trackQuestionViewed(questionId, quizSession.progressValue.value)
    },
    { immediate: true }
  )

  watch(
    [
      () => quizSession.phase.value,
      () => quizSession.hasRestoredPersistedState.value
    ] as const,
    ([phase, hasRestoredPersistedState], previousState) => {
      const previousPhase = previousState?.[0]
      const previouslyRestoredPersistedState = previousState?.[1] ?? false

      if (
        !hasRestoredPersistedState
        || !shouldEmitEvents()
        || phase !== 'result'
        || previousPhase === 'result'
        || quizSession.hasCompletedAttempt.value
        || hasTrackedCompletion.value
      ) {
        return
      }

      if (!previouslyRestoredPersistedState && quizSession.didRestorePersistedState.value) {
        hasTrackedCompletion.value = true
        return
      }

      trackCompleted()
    }
  )
}
