export { getPortalErrorStatusCode } from '~/utils/http-status'

export const DEFAULT_PORTAL_SUBMISSION_ERROR_MESSAGE = 'We could not submit your request. Please try again.'
const PORTAL_API_CONFIG_ERROR_MESSAGE = 'Portal API base URL is not configured. Set NUXT_PUBLIC_PORTAL_API_BASE_URL to an http or https origin, without a path, query, fragment, or credentials.'

export class PortalApiConfigurationError extends Error {
  constructor(message = PORTAL_API_CONFIG_ERROR_MESSAGE) {
    super(message)
    this.name = 'PortalApiConfigurationError'
  }
}

export type PortalRequestFailure = 'network' | 'aborted' | 'timeout'

const PORTAL_REQUEST_MESSAGES: Record<PortalRequestFailure, string> = {
  network: 'We could not confirm whether your request was received. Check your connection before submitting again.',
  aborted: 'The request was interrupted. We could not confirm whether it was received. Check before submitting again.',
  timeout: 'The request timed out. We could not confirm whether it was received. Check before submitting again.'
}

/** Cancellation or a deadline stops waiting; it cannot undo an accepted server submission. */
export class PortalRequestError extends Error {
  constructor(public readonly kind: PortalRequestFailure, cause?: unknown) {
    super(PORTAL_REQUEST_MESSAGES[kind], { cause })
    this.name = 'PortalRequestError'
  }
}

export const isPortalApiConfigurationError = (error: unknown): error is PortalApiConfigurationError => {
  return error instanceof PortalApiConfigurationError
}

/**
 * Converts Nuxt/fetch/native errors into a user-facing submission message.
 */
export const getPortalSubmissionErrorMessage = (
  error: unknown,
  fallbackMessage = DEFAULT_PORTAL_SUBMISSION_ERROR_MESSAGE
): string => {
  if (isPortalApiConfigurationError(error)) {
    return fallbackMessage
  }

  if (
    typeof error === 'object'
    && error !== null
    && 'data' in error
    && typeof error.data === 'object'
    && error.data !== null
    && 'message' in error.data
    && typeof error.data.message === 'string'
  ) {
    return error.data.message
  }

  if (
    typeof error === 'object'
    && error !== null
    && 'statusMessage' in error
    && typeof error.statusMessage === 'string'
  ) {
    return error.statusMessage
  }

  if (error instanceof Error) {
    return error.message
  }

  return fallbackMessage
}
