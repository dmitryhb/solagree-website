import { websitePortalFetcher } from '~/services/portal-api'

/** Provides the runtime portal origin and Nuxt fetcher for portal services. */
export const usePortalApi = () => {
  const config = useRuntimeConfig()
  return {
    get portalApiBaseUrl() { return config.public.portalApiBaseUrl },
    fetcher: websitePortalFetcher
  } as const
}
