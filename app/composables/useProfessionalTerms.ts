import type { ProfessionalTermsAvailability } from '#shared/types/professional-terms'
import { usePortalApi } from '~/composables/usePortalApi'
import { fetchProfessionalTerms } from '~/services/professional-terms-api'

/** Loads the portal's current approved document in the browser for the static website. */
export const useProfessionalTerms = () => {
  const terms = ref<ProfessionalTermsAvailability>({ available: false, current: null })
  const { portalApiBaseUrl, fetcher } = usePortalApi()

  const refresh = async (): Promise<void> => {
    try {
      const response = await fetchProfessionalTerms({ portalApiBaseUrl, fetcher })
      terms.value = response?.available === true && response.current?.version && response.current.url
        ? response
        : { available: false, current: null }
    } catch {
      terms.value = { available: false, current: null }
    }
  }

  onMounted(() => { void refresh() })

  return { terms, refresh }
}
