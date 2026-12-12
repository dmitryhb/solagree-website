import { normalizePortalApiBaseUrl } from './config'
import { DEFAULT_PORTAL_SUBMISSION_ERROR_MESSAGE } from './errors'
import { runPortalRequest, type PortalFetcher, type PortalRequestOptions } from './transport'

/** Shared portal endpoint for contact messages and webinar registrations. */
export const PORTAL_CONTACT_SUBMISSIONS_ENDPOINT = '/api/contact-submissions'

export interface PortalSubmitOptions<TBody> extends PortalRequestOptions {
  portalApiBaseUrl: string
  fetcher: PortalFetcher<TBody>
}

/**
 * Guard for required string fields on portal responses.
 */
export const isNonEmptyString = (value: unknown): value is string => {
  return typeof value === 'string' && value.length > 0
}

/**
 * Parses a non-error 2xx portal response into the endpoint's success value.
 *
 * Return the parsed success value, or `null` when the response does not
 * satisfy the endpoint's documented success shape.
 */
export type PortalSuccessParser<TSuccess> = (response: object) => TSuccess | null

/**
 * Success parser for endpoints whose response carries a `submissionId`.
 *
 * Requires a non-empty string `submissionId`, mirroring the shared
 * `ContactSubmissionApiResponse` contract.
 */
export const parsePortalSubmissionIdSuccess = <TSuccess extends { submissionId: string }>(
  response: object
): TSuccess | null => {
  return 'submissionId' in response && isNonEmptyString(response.submissionId)
    ? response as TSuccess
    : null
}

/**
 * Success parser for application endpoints whose response carries an
 * `applicationId`.
 */
export const parsePortalApplicationIdSuccess = <TSuccess extends { applicationId: string }>(
  response: object
): TSuccess | null => {
  return 'applicationId' in response && isNonEmptyString(response.applicationId)
    ? response as TSuccess
    : null
}

/**
 * Success parser for endpoints whose response carries a `requestId`.
 *
 * Requires a non-empty string `requestId`, mirroring the shared
 * `ConsultRequestApiResponse` contract.
 */
export const parsePortalRequestIdSuccess = <TSuccess extends { requestId: string }>(
  response: object
): TSuccess | null => {
  return 'requestId' in response && isNonEmptyString(response.requestId)
    ? response as TSuccess
    : null
}

/**
 * Shared POST submission helper used by all portal submission services.
 *
 * Runtime contract:
 * - the raw response is guarded as a non-null object before any property access;
 * - an explicit portal error response throws its safe message or the fallback;
 * - malformed 2xx responses throw the user-safe fallback instead of leaking
 *   native errors such as `Cannot use 'in' operator` through the UI.
 *
 * HTTP and configuration errors retain their contract. Transport failures are
 * classified without claiming the server rejected or canceled a submission.
 */
export const submitToPortal = async <TPayload, TSuccess>(
  options: PortalSubmitOptions<TPayload> & {
    /** Endpoint path appended to the normalized portal base URL. */
    endpoint: string
    /** Request body submitted with the POST. */
    payload: TPayload
    /**
     * Validates the 2xx response shape and returns the endpoint's success
     * value, or `null` when the response is malformed.
     */
    parseSuccess: PortalSuccessParser<TSuccess>
    /**
     * User-safe message thrown when the portal reports an error without a
     * message, or when the success response is malformed. Defaults to the
     * shared portal submission failure message.
     */
    fallbackMessage?: string
  }
): Promise<TSuccess> => {
  const fallbackMessage = options.fallbackMessage ?? DEFAULT_PORTAL_SUBMISSION_ERROR_MESSAGE
  const portalApiBaseUrl = normalizePortalApiBaseUrl(options.portalApiBaseUrl)

  const response: unknown = await runPortalRequest(
    signal => options.fetcher<unknown>(
      `${portalApiBaseUrl}${options.endpoint}`,
      { method: 'POST', body: options.payload, signal, retry: 0 }
    ),
    options
  )

  if (typeof response !== 'object' || response === null) {
    throw new Error(fallbackMessage)
  }

  const responseObject = response as Record<string, unknown>

  if (responseObject.error) {
    throw new Error(isNonEmptyString(responseObject.message) ? responseObject.message : fallbackMessage)
  }

  const success = options.parseSuccess(responseObject)

  if (success === null || success === undefined) {
    throw new Error(fallbackMessage)
  }

  return success
}
