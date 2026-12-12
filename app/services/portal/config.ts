import { isPortalApiConfigurationError, PortalApiConfigurationError } from './errors'

/** Only an HTTP(S) origin is accepted; endpoint paths are owned by services. */
export const normalizePortalApiBaseUrl = (portalApiBaseUrl: string): string => {
  const value = String(portalApiBaseUrl || '').trim()
  if (!value) throw new PortalApiConfigurationError()

  try {
    const parsedUrl = new URL(value)
    // Inspect the supplied suffix too: URL parsing erases empty ?/#, dot paths,
    // backslashes and empty credentials, which must not conceal invalid config.
    const originOnly = /^https?:\/\/[^/\\?#@]+\/?$/i.test(value)
    if (!originOnly || !['http:', 'https:'].includes(parsedUrl.protocol)
      || parsedUrl.username || parsedUrl.password || parsedUrl.pathname !== '/'
      || parsedUrl.search || parsedUrl.hash) {
      throw new PortalApiConfigurationError(
        'Portal API base URL must be an http or https origin, without a path, query, fragment, or credentials. Set NUXT_PUBLIC_PORTAL_API_BASE_URL to an origin such as https://portal.example.com.'
      )
    }
    return parsedUrl.origin
  } catch (error) {
    if (isPortalApiConfigurationError(error)) throw error
    throw new PortalApiConfigurationError(
      'Portal API base URL is invalid. Set NUXT_PUBLIC_PORTAL_API_BASE_URL to an http or https origin such as https://portal.example.com.'
    )
  }
}
