import type { Ref } from 'vue'
import { getPortalRouteErrorDetails } from '~/services/portal-api'
import type { PortalRouteErrorOptions } from '~/services/portal-api'

export const createPortalRouteError = (error: unknown, options: PortalRouteErrorOptions) => {
  return createError({
    ...getPortalRouteErrorDetails(error, options),
    fatal: true
  })
}

export const usePortalRouteError = (routeError: Ref<ReturnType<typeof createError> | null>) => {
  if (routeError.value) {
    throw routeError.value
  }

  watch(routeError, (error) => {
    if (error) {
      showError(error)
    }
  })
}
