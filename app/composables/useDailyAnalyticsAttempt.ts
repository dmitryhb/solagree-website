import { createAnalyticsAttempt, type AttemptEvent } from '~/utils/analytics-attempt'
import { createAnalyticsQueue } from '~/utils/analytics-queue'
import { createSafeBrowserStorage } from '~/utils/browser-storage'
import { captureAnalytics } from '~/services/analytics-capture-api'
import { MARKETING_ORIGIN_STORAGE_KEY, parseBrowserMarketingCapture } from '~/services/marketing-origin'

/** Default-off capture also respects the existing host analytics setting. Failed delivery retains bounded PII-free retries. */
export const useDailyAnalyticsAttempt = (instrument: 'quiz' | 'qualifier', enabled: () => boolean) => {
  const config = useRuntimeConfig()
  const storage = createSafeBrowserStorage(() => window.localStorage)
  const queue = createAnalyticsQueue(storage, instrument)
  let sending = false
  const isEnabled = () => import.meta.client && config.public.analyticsCaptureEnabled === true && enabled()

  const flush = async () => {
    if (!isEnabled() || sending) return
    sending = true
    try {
      while (isEnabled()) {
        const first = queue.read()[0]
        if (!first) break
        await captureAnalytics(config.public.portalApiBaseUrl, first)
        queue.remove(first.event.eventId)
      }
    } catch {
      /* Retain exact event/context for the next interaction or reload. */
    } finally {
      sending = false
    }
  }

  const emit = (event: AttemptEvent) => {
    if (!isEnabled()) return
    const context = parseBrowserMarketingCapture(storage.getItem(MARKETING_ORIGIN_STORAGE_KEY))?.context ?? null
    queue.append({ event, context })
    void flush()
  }

  const attempt = createAnalyticsAttempt({ storage, instrument, emit })
  onMounted(() => { void flush() })

  return {
    restore: (legacy: boolean, completed = false) => {
      if (isEnabled()) attempt.restore(legacy, completed)
    },
    mutate: () => {
      if (isEnabled()) attempt.mutate()
    },
    result: (outcome: string) => {
      if (isEnabled()) attempt.result(outcome)
    },
    cta: (outcome: string) => {
      if (isEnabled()) attempt.cta(outcome)
    },
    reset: () => {
      if (isEnabled()) attempt.reset()
    }
  }
}
