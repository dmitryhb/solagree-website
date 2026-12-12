export { normalizePortalApiBaseUrl } from './portal/config'
export {
  getPortalErrorStatusCode,
  getPortalSubmissionErrorMessage,
  isPortalApiConfigurationError,
  PortalApiConfigurationError,
  PortalRequestError,
  type PortalRequestFailure
} from './portal/errors'
export { websitePortalFetcher } from './portal/nuxt-fetcher'
export {
  getPortalRouteErrorDetails,
  type PortalRouteErrorDetails,
  type PortalRouteErrorOptions
} from './portal/route-errors'
export {
  isNonEmptyString,
  parsePortalApplicationIdSuccess,
  parsePortalRequestIdSuccess,
  parsePortalSubmissionIdSuccess,
  PORTAL_CONTACT_SUBMISSIONS_ENDPOINT,
  submitToPortal,
  type PortalSubmitOptions,
  type PortalSuccessParser
} from './portal/submission'
export {
  DEFAULT_PORTAL_REQUEST_TIMEOUT_MS,
  fetchFromPortal,
  MAX_PORTAL_REQUEST_TIMEOUT_MS,
  type PortalFetcher,
  type PortalFetchOptions,
  type PortalGetFetcher,
  type PortalGetFetchOptions,
  type PortalRequestOptions
} from './portal/transport'
