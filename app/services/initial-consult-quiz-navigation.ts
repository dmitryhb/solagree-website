import type { RouteLocationNormalized, RouteLocationNormalizedLoaded, Router } from 'vue-router'
import type { InitialConsultQuizAttemptResponse } from '#shared/contracts/initial-consult-quiz'
import { getInitialConsultBookingTrackingContext } from '#shared/initial-consult-booking'

const bookingPath = '/book-a-solagree-consult'

export const getInitialConsultQuizBookingTarget = (event: MouseEvent): string | null => {
  const anchor = event.currentTarget
  if (
    event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
    || !(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute('download')
  ) return null

  const target = anchor.target || document.querySelector<HTMLBaseElement>('base[target]')?.target
  const href = anchor.getAttribute('href')
  if ((target && target.toLowerCase() !== '_self') || !href || href.includes('#')) return null
  if (href !== bookingPath && !href.startsWith(`${bookingPath}?`)) return null
  let url: URL
  try {
    url = new URL(anchor.href)
  } catch {
    return null
  }
  if (url.origin !== window.location.origin || url.pathname !== bookingPath) return null

  const query = Object.fromEntries(url.searchParams)
  const tracking = getInitialConsultBookingTrackingContext(query)
  if ([...url.searchParams].length !== Object.keys(tracking).length) return null

  return `${url.pathname}${url.search}`
}

interface QuizTransfer {
  route: RouteLocationNormalizedLoaded
  attempt: InitialConsultQuizAttemptResponse
  clear: () => void
}

const transfers = new WeakMap<Router, QuizTransfer>()
const recipients = new WeakMap<Router, (transfer: QuizTransfer) => void>()

/** Claims a transfer once, for the exact route object created by the originating push. */
export const receiveInitialConsultQuizAttempt = (
  router: Router,
  route: RouteLocationNormalizedLoaded,
  receive: (attempt: InitialConsultQuizAttemptResponse) => void
): (() => void) => {
  const claim = (transfer: QuizTransfer) => {
    if (transfer.route !== route || transfer.route !== router.currentRoute.value) return
    transfer.clear()
    if (Date.parse(transfer.attempt.expiresAt) > Date.now()) receive(transfer.attempt)
  }

  recipients.set(router, claim)
  const transfer = transfers.get(router)
  if (transfer) claim(transfer)
  return () => {
    if (recipients.get(router) === claim) recipients.delete(router)
  }
}

/** Issues during the originating push and publishes only when that navigation wins. */
export const navigateToInitialConsultFromQuiz = async (
  router: Router,
  target: string,
  issue: (signal: AbortSignal) => Promise<InitialConsultQuizAttemptResponse | null>,
  signal: AbortSignal
): Promise<void> => {
  const source = router.currentRoute.value
  const expected = router.resolve(target).fullPath
  const issuance: { route?: RouteLocationNormalized, attempt?: InitialConsultQuizAttemptResponse | null } = {}
  const departure = new AbortController()
  const onDeparture = () => departure.abort()
  signal.addEventListener('abort', onDeparture, { once: true })
  window.addEventListener('pagehide', onDeparture)
  window.addEventListener('popstate', onDeparture)
  const removeHook = router.beforeResolve(async (to, from) => {
    if (issuance.route || from !== source || to.fullPath !== expected || to.redirectedFrom) {
      onDeparture()
      return
    }
    if (signal.aborted || departure.signal.aborted) return false
    issuance.route = to
    issuance.attempt = await issue(departure.signal)
    if (signal.aborted || departure.signal.aborted) return false
  })

  try {
    const failure = await router.push(target)
    const destination = router.currentRoute.value
    const attempt = issuance.attempt
    if (
      failure || !attempt || signal.aborted || departure.signal.aborted
      || destination !== issuance.route
    ) return
    const remaining = Date.parse(attempt.expiresAt) - Date.now()
    if (remaining <= 0) return

    transfers.get(router)?.clear()
    const clear = () => {
      if (transfers.get(router) === transfer) transfers.delete(router)
      removeRouteHook()
      window.removeEventListener('pagehide', clear)
      window.removeEventListener('popstate', clear)
      window.clearTimeout(timer)
    }
    const transfer: QuizTransfer = { route: destination, attempt, clear }
    const removeRouteHook = router.afterEach((to, _, failure) => {
      if (!failure && to !== transfer.route) clear()
    })
    const timer = window.setTimeout(clear, remaining)
    transfers.set(router, transfer)
    window.addEventListener('pagehide', clear)
    window.addEventListener('popstate', clear)
    recipients.get(router)?.(transfer)
  } catch {
    /* The real link remains available when the router cannot navigate. */
  } finally {
    removeHook()
    signal.removeEventListener('abort', onDeparture)
    window.removeEventListener('pagehide', onDeparture)
    window.removeEventListener('popstate', onDeparture)
  }
}
