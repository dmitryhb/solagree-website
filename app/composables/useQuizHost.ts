import { useHostRuntime } from '~/composables/useHostRuntime'
import { useQuizHostAnalytics } from '~/composables/useQuizHostAnalytics'
import { useQuizLifecycleTracking } from '~/composables/useQuizLifecycleTracking'
import { resolveQuizHostConfig, resolveQuizResultViewForHost } from '~/utils/quiz-host'
import type { QuizHostConfigInput, QuizHostEvent, QuizQuestionId } from '~/types/quiz'
import type { useQuizSession } from '~/composables/useQuizSession'

interface UseQuizHostOptions {
  hostConfig?: MaybeRefOrGetter<QuizHostConfigInput | undefined>
  onEvent?: (event: QuizHostEvent) => void
}

/**
 * Connects quiz session state to host configuration, CTA overrides, and embed events.
 */
export const useQuizHost = (
  quizSession: ReturnType<typeof useQuizSession>,
  options: UseQuizHostOptions = {}
) => {
  const runtime = useHostRuntime({
    namespace: 'solagreeQuiz',
    sessionIdPrefix: 'quiz',
    resolveConfig: resolveQuizHostConfig,
    instrument: 'quiz',
    eventKeys: { mode: 'quiz_mode', sessionId: 'quiz_session_id' },
    hostOptions: options
  })
  const { hostConfig } = runtime
  const analytics = useQuizHostAnalytics(quizSession, runtime)
  const resolvedResultView = computed(() => {
    const result = quizSession.resultView.value
    return result ? resolveQuizResultViewForHost(result, hostConfig.value) : undefined
  })

  const handleSingleAnswer = (questionId: QuizQuestionId, value: string | undefined) => {
    const previousValue = quizSession.answers.value[questionId]
    quizSession.setSingleAnswer(questionId, value)
    analytics.trackAnswer(questionId, previousValue !== quizSession.answers.value[questionId])
  }

  const handleMultiAnswer = (questionId: QuizQuestionId, payload: { value: string, checked: boolean }) => {
    const previousValue = JSON.stringify(quizSession.answers.value[questionId])
    quizSession.toggleMultiAnswer(questionId, payload.value, payload.checked)
    analytics.trackAnswer(questionId, previousValue !== JSON.stringify(quizSession.answers.value[questionId]))
  }

  const handleAdvance = () => {
    const fromQuestionId = quizSession.currentQuestionId.value
    const previousPhase = quizSession.phase.value

    quizSession.goNext()
    analytics.trackProgress(fromQuestionId, previousPhase)
  }

  const handleBack = () => {
    quizSession.goBack()
  }

  const handleReset = () => {
    quizSession.reset()
    analytics.trackReset()
  }

  useQuizLifecycleTracking(quizSession, runtime.shouldEmitEvents, analytics)

  return {
    hostConfig,
    resolvedResultView,
    handleSingleAnswer,
    handleMultiAnswer,
    handleAdvance,
    handleBack,
    handleReset,
    handleResultCtaClick: analytics.handleResultCtaClick
  }
}
