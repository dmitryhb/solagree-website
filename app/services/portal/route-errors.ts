import { getPortalErrorStatusCode, isPortalApiConfigurationError } from './errors'

export interface PortalRouteErrorOptions {
  fallbackStatusCode: number
  unavailableStatusMessage: string
}

export interface PortalRouteErrorDetails {
  statusCode: number
  statusMessage?: string
}

/**
 * Converts a portal lookup failure into route-safe status details. A 404 is
 * reserved for portal-confirmed missing resources; configuration, network,
 * malformed-payload, and other upstream failures retain their own status or
 * use the caller's gateway fallback and message.
 */
export const getPortalRouteErrorDetails = (
  error: unknown,
  options: PortalRouteErrorOptions
): PortalRouteErrorDetails => {
  if (isPortalApiConfigurationError(error)) {
    return {
      statusCode: 500,
      statusMessage: options.unavailableStatusMessage
    }
  }

  const statusCode = getPortalErrorStatusCode(error)

  if (statusCode === 404) {
    return { statusCode }
  }

  if (statusCode !== null && statusCode >= 400) {
    return {
      statusCode,
      statusMessage: options.unavailableStatusMessage
    }
  }

  return {
    statusCode: options.fallbackStatusCode,
    statusMessage: options.unavailableStatusMessage
  }
}
