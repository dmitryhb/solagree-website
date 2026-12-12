import { getCurrentScope, onScopeDispose } from 'vue'
import { usePortalApi } from '~/composables/usePortalApi'

export const usePortalFormSubmissionOptions = () => {
  const portalApi = usePortalApi()
  const controller = new AbortController()
  if (getCurrentScope()) onScopeDispose(() => controller.abort())

  return {
    ...portalApi,
    signal: controller.signal
  } as const
}
