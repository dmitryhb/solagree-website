import type { useQuizSession } from '~/composables/useQuizSession'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { solagreeQuizStorageKey } from '~/data/quiz'
import { issueInitialConsultQuizAttempt } from '~/services/initial-consult-quiz-api'
import { getInitialConsultQuizBookingTarget, navigateToInitialConsultFromQuiz } from '~/services/initial-consult-quiz-navigation'
import { getCompletedConsultQuizAnswers } from '~/utils/consult-quiz-answers'

const completionWindowMs = 30 * 60 * 1000

/** Allows a single in-frame booking click for a freshly completed visitor quiz. */
export const useInitialConsultQuizCta = (session: ReturnType<typeof useQuizSession>) => {
  const config = useRuntimeConfig()
  const router = useRouter()
  const enabled = import.meta.client && config.public.initialConsultQuizEnabled === true
  let completion: { attemptId: string, time: number } | null = null
  let needsEdit = false
  let pending: { operation: AbortController, source: RouteLocationNormalizedLoaded } | null = null

  const invalidate = () => {
    completion = null
    pending?.operation.abort()
  }
  const invalidateTab = () => {
    invalidate()
    needsEdit = true
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === solagreeQuizStorageKey || event.key === null) invalidateTab()
  }

  if (enabled) {
    onMounted(() => {
      needsEdit = session.hasCompletedAttempt.value || session.phase.value === 'result'
      window.addEventListener('pagehide', invalidateTab)
      window.addEventListener('popstate', invalidateTab)
      window.addEventListener('storage', onStorage)
    })
    onBeforeUnmount(() => {
      completion = null
      if (pending?.source === router.currentRoute.value) pending.operation.abort()
      window.removeEventListener('pagehide', invalidateTab)
      window.removeEventListener('popstate', invalidateTab)
      window.removeEventListener('storage', onStorage)
    })
    watch(session.phase, (phase) => {
      if (phase !== 'result') invalidate()
    }, { flush: 'sync' })
    watch(session.answers, (answers, previous) => {
      if (JSON.stringify(answers) === JSON.stringify(previous)) return
      invalidate()
      needsEdit = false
    }, { flush: 'sync' })
  }

  const complete = () => {
    if (!enabled || needsEdit) return
    needsEdit = true
    const attemptId = window.crypto?.randomUUID?.()
    if (attemptId) completion = { attemptId, time: Date.now() }
  }

  const handleClick = (event: MouseEvent): boolean => {
    if (!enabled) return false
    const target = getInitialConsultQuizBookingTarget(event)
    if (!target) return false
    if (pending) {
      event.preventDefault()
      return true
    }

    const eligible = completion
    completion = null
    if (!eligible || session.phase.value !== 'result') return false
    const elapsed = Date.now() - eligible.time
    if (elapsed < 0 || elapsed >= completionWindowMs) return false

    const quizAnswers = getCompletedConsultQuizAnswers(session.answers.value)
    if (quizAnswers.length === 0) return false

    event.preventDefault()
    const operation = new AbortController()
    pending = { operation, source: router.currentRoute.value }

    void navigateToInitialConsultFromQuiz(
      router,
      target,
      signal => issueInitialConsultQuizAttempt(config.public.portalApiBaseUrl, {
        attemptId: eligible.attemptId,
        source: 'quiz',
        quizAnswers
      }, signal),
      operation.signal
    ).finally(() => {
      pending = null
    })

    return false
  }

  return { complete, handleClick }
}
