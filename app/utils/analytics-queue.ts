import type { BrowserMarketingContext } from '~/services/marketing-origin'
import type { AttemptEvent } from '~/utils/analytics-attempt'
import type { BrowserStorage } from '~/utils/browser-storage'

/** A pending event and the context captured when it was queued. */
export interface PendingAnalyticsCapture {
  event: AttemptEvent
  context: BrowserMarketingContext | null
}

const queueLimit = 100

/** Stores the most recent 100 pending captures per instrument and reads them oldest first. */
export const createAnalyticsQueue = (storage: BrowserStorage, instrument: AttemptEvent['instrument']) => {
  const key = `solagree.analytics.pending.v1:${instrument}`

  const read = (): PendingAnalyticsCapture[] => {
    try {
      const entries = JSON.parse(storage.getItem(key) ?? '[]') as unknown
      if (!Array.isArray(entries)) return []
      return entries.filter((pending): pending is PendingAnalyticsCapture => Boolean(
        pending && typeof pending === 'object' && 'event' in pending && pending.event
        && typeof pending.event === 'object' && 'instrument' in pending.event && pending.event.instrument === instrument
      )).slice(-queueLimit)
    } catch {
      return []
    }
  }

  const append = (capture: PendingAnalyticsCapture): void => {
    storage.setItem(key, JSON.stringify([...read(), capture].slice(-queueLimit)))
  }

  const remove = (eventId: string): void => {
    storage.setItem(key, JSON.stringify(read().filter(pending => pending.event.eventId !== eventId)))
  }

  return { read, append, remove }
}
