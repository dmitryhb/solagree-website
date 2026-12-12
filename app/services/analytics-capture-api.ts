import { normalizePortalApiBaseUrl } from '~/services/portal-api'
import type { PendingAnalyticsCapture } from '~/utils/analytics-queue'

/** Posts the queued event and context as stored, with keepalive during navigation. */
export const captureAnalytics = (portalApiBaseUrl: string, body: PendingAnalyticsCapture): Promise<unknown> =>
  $fetch(`${normalizePortalApiBaseUrl(portalApiBaseUrl)}/api/analytics/capture`, {
    method: 'POST',
    body,
    keepalive: true
  })
