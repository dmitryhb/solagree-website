import type { BrowserMarketingCapture, BrowserMarketingContext } from '~/services/marketing-origin'
import { normalizePortalApiBaseUrl } from '~/services/portal-api'

interface MarketingOriginCaptureBody {
  context: BrowserMarketingContext | null
  referralCode: string | null
  entrySurface: 'co_branded' | 'booking' | 'quiz' | 'website'
}

/** Posts one observed route touch for the caller's marketing-origin queue. */
export const captureMarketingOrigin = (
  portalApiBaseUrl: string,
  body: MarketingOriginCaptureBody
): Promise<BrowserMarketingCapture> =>
  $fetch<BrowserMarketingCapture>(`${normalizePortalApiBaseUrl(portalApiBaseUrl)}/api/marketing-origin/capture`, {
    method: 'POST',
    body
  })
