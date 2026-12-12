import type { ProfessionalTermsAvailability } from '#shared/types/professional-terms'
import { fetchFromPortal, normalizePortalApiBaseUrl, type PortalGetFetcher } from '~/services/portal-api'

/** Fetches the currently approved professional terms through the portal GET transport. */
export const fetchProfessionalTerms = (
  { portalApiBaseUrl, fetcher }: { portalApiBaseUrl: string, fetcher: PortalGetFetcher }
): Promise<ProfessionalTermsAvailability> => fetchFromPortal<ProfessionalTermsAvailability>(
  `${normalizePortalApiBaseUrl(portalApiBaseUrl)}/api/public/professional-terms`,
  { fetcher }
)
