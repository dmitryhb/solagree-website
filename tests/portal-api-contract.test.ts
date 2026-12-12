import { afterEach, describe, expect, it, vi } from 'vitest'
import * as portalApi from '../app/services/portal-api'
import { prepareWebsiteMarketingSubmission } from '../app/services/marketing-origin'
import { getPortalErrorStatusCode } from '../app/utils/http-status'

vi.mock('../app/services/marketing-origin', () => ({ prepareWebsiteMarketingSubmission: vi.fn() }))

const origin = 'https://portal.example'
const routeOptions = { fallbackStatusCode: 502, unavailableStatusMessage: 'Portal unavailable' }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('Portal API public contract', () => {
  it('exposes the established runtime exports', () => {
    expect(Object.keys(portalApi).sort()).toEqual([
      'DEFAULT_PORTAL_REQUEST_TIMEOUT_MS',
      'MAX_PORTAL_REQUEST_TIMEOUT_MS',
      'PORTAL_CONTACT_SUBMISSIONS_ENDPOINT',
      'PortalApiConfigurationError',
      'PortalRequestError',
      'fetchFromPortal',
      'getPortalErrorStatusCode',
      'getPortalRouteErrorDetails',
      'getPortalSubmissionErrorMessage',
      'isNonEmptyString',
      'isPortalApiConfigurationError',
      'normalizePortalApiBaseUrl',
      'parsePortalApplicationIdSuccess',
      'parsePortalRequestIdSuccess',
      'parsePortalSubmissionIdSuccess',
      'submitToPortal',
      'websitePortalFetcher'
    ])
    expect(portalApi.getPortalErrorStatusCode).toBe(getPortalErrorStatusCode)
  })

  it('uses the public configuration error across transport and route handling', async () => {
    const fetcher = vi.fn()
    const result = await portalApi.fetchFromPortal(origin, { fetcher, timeoutMs: 0 }).catch((error: unknown) => error)
    expect(result).toBeInstanceOf(portalApi.PortalApiConfigurationError)
    expect(portalApi.isPortalApiConfigurationError(result)).toBe(true)
    expect(portalApi.getPortalRouteErrorDetails(result, routeOptions))
      .toEqual({ statusCode: 500, statusMessage: routeOptions.unavailableStatusMessage })
    expect(portalApi.getPortalSubmissionErrorMessage(result)).toBe('We could not submit your request. Please try again.')
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('preserves the identity, cause, and exact message of a public request error', async () => {
    const cause = new TypeError('Fixture connection failure')
    const error = new portalApi.PortalRequestError('network', cause)
    const fetcher = vi.fn(async () => { throw error })
    await expect(portalApi.fetchFromPortal(origin, { fetcher })).rejects.toBe(error)
    expect(error.cause).toBe(cause)
    expect(portalApi.getPortalSubmissionErrorMessage(error))
      .toBe('We could not confirm whether your request was received. Check your connection before submitting again.')
  })
})

describe('Portal API Nuxt adapter contract', () => {
  it('supports a one-argument GET without preparing attribution', async () => {
    const response = { ok: true }
    const rawFetch = vi.fn(async () => response)
    vi.stubGlobal('$fetch', rawFetch)
    await expect(portalApi.websitePortalFetcher(origin)).resolves.toBe(response)
    expect(rawFetch).toHaveBeenCalledExactlyOnceWith(origin, { retry: 0 })
    expect(prepareWebsiteMarketingSubmission).not.toHaveBeenCalled()
  })

  it.each([true, false])('sends the prepared POST body and completes attribution only on success (ok=%s)', async (ok) => {
    const request = `${origin}/api/contact-submissions?source=fixture`
    const body = { name: 'Fixture' }
    const preparedBody = { ...body, submissionId: 'fixture' }
    const complete = vi.fn()
    const signal = new AbortController().signal
    const response = { ok }
    const rawFetch = vi.fn(async () => response)
    vi.mocked(prepareWebsiteMarketingSubmission).mockResolvedValueOnce({ body: preparedBody, complete })
    vi.stubGlobal('$fetch', rawFetch)

    await expect(portalApi.websitePortalFetcher(request, { method: 'POST', body, signal })).resolves.toBe(response)
    expect(prepareWebsiteMarketingSubmission).toHaveBeenCalledExactlyOnceWith('/api/contact-submissions', body)
    expect(rawFetch).toHaveBeenCalledExactlyOnceWith(request, { method: 'POST', body: preparedBody, signal, retry: 0 })
    expect(complete).toHaveBeenCalledTimes(ok ? 1 : 0)
  })
})
