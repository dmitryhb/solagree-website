/**
 * Reads an HTTP status from Nuxt/fetch failures without assuming an error
 * shape for network or native failures.
 */
export const getPortalErrorStatusCode = (error: unknown): number | null => {
  if (typeof error !== 'object' || error === null || !('statusCode' in error)) {
    return null
  }

  const { statusCode } = error as { statusCode?: unknown }

  return typeof statusCode === 'number' ? statusCode : null
}
