import { confirmInitialConsultQuizAttempt } from '~/services/initial-consult-quiz-api'
import { receiveInitialConsultQuizAttempt } from '~/services/initial-consult-quiz-navigation'
import { isInitialConsultBookingUid } from '~/utils/initial-consult-quiz-values'

/** Holds the reference and the private confirmation capability for one booking page visit. */
export const useInitialConsultBookingQuiz = () => {
  const config = useRuntimeConfig()
  const router = useRouter()
  const reference = ref<string>()
  let confirmBooking = (_bookingUid: string) => {}

  if (import.meta.client && config.public.initialConsultQuizEnabled === true) {
    let release = () => {}
    onMounted(() => {
      const route = router.currentRoute.value
      const lifetime = new AbortController()
      let confirmationToken: string | undefined
      let expiry = 0
      let timer: number | undefined

      const clear = () => {
        lifetime.abort()
        confirmationToken = undefined
        reference.value = undefined
        window.clearTimeout(timer)
      }

      const stopReceiving = receiveInitialConsultQuizAttempt(router, route, (attempt) => {
        if (lifetime.signal.aborted) return
        expiry = Date.parse(attempt.expiresAt)
        confirmationToken = attempt.confirmationToken
        reference.value = attempt.reference
        timer = window.setTimeout(clear, expiry - Date.now())
      })

      window.addEventListener('pagehide', clear)
      window.addEventListener('popstate', clear)
      const stopWatching = watch(router.currentRoute, clear, { flush: 'sync' })
      release = () => {
        clear()
        stopReceiving()
        stopWatching()
        window.removeEventListener('pagehide', clear)
        window.removeEventListener('popstate', clear)
      }

      confirmBooking = (bookingUid: string) => {
        if (
          !confirmationToken || lifetime.signal.aborted || Date.now() >= expiry
          || router.currentRoute.value !== route || !isInitialConsultBookingUid(bookingUid)
        ) return
        const token = confirmationToken
        confirmationToken = undefined
        void confirmInitialConsultQuizAttempt(config.public.portalApiBaseUrl, {
          bookingUid,
          confirmationToken: token
        }, lifetime.signal)
      }
    })
    onBeforeUnmount(() => release())
  }

  return { reference, confirm: (bookingUid: string) => confirmBooking(bookingUid) }
}
