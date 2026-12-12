import type { Ref } from 'vue'
import { usePortalApi } from '~/composables/usePortalApi'
import { getPortalErrorStatusCode } from '~/services/portal-api'
import { getWebinarRecordingUrl, resolveWebinarAccess } from '~/services/webinar-catalog-api'

export const useWebinarAccess = (id: Ref<string>) => {
  const route = useRoute()
  const portalApi = usePortalApi()
  const recordingSrc = ref('')
  const recordingRegion = ref<HTMLElement | null>(null)
  const accessRecoveryMessage = ref('')
  watch(id, () => {
    recordingSrc.value = ''
    accessRecoveryMessage.value = ''
  })

  const unlockRecording = async (accessPath: string): Promise<void> => {
    recordingSrc.value = getWebinarRecordingUrl(portalApi.portalApiBaseUrl, accessPath)
    await nextTick()
    recordingRegion.value?.focus()
  }

  // Keep the capability out of anchor URLs that analytics may collect as outbound links.
  const openRecording = (): void => {
    window.open(recordingSrc.value, '_blank', 'noopener,noreferrer')
  }

  const consumeAccessToken = (): string | null | undefined => {
    const hash = window.location.hash
    if (!hash) return undefined

    const parameters = new URLSearchParams(hash.slice(1))
    if (!parameters.has('access_token')) return undefined

    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`)
    return parameters.get('access_token') || null
  }

  let accessRequest = 0
  const resolveFragmentAccess = async (): Promise<void> => {
    const token = consumeAccessToken()
    if (token === undefined) return
    const request = ++accessRequest
    recordingSrc.value = ''
    accessRecoveryMessage.value = ''
    if (token === null) {
      accessRecoveryMessage.value = 'We could not verify this access link. Submit the form below to request a new one.'
      return
    }

    const webinarId = id.value
    try {
      const access = await resolveWebinarAccess(webinarId, token, portalApi)
      if (id.value === webinarId && request === accessRequest) await unlockRecording(access.accessPath)
    } catch (error: unknown) {
      if (id.value !== webinarId || request !== accessRequest) return
      accessRecoveryMessage.value = getPortalErrorStatusCode(error) === 410
        ? 'This access link has expired. Submit the form below to request another viewing link.'
        : 'We could not verify this access link. Submit the form below to request a new one.'
    }
  }

  // Hash-only email navigation reuses this page rather than mounting it again.
  const handleHashChange = (): void => { void resolveFragmentAccess() }
  watch(() => route.fullPath, () => {
    if (import.meta.client) handleHashChange()
  }, { flush: 'post' })
  onMounted(() => {
    window.addEventListener('hashchange', handleHashChange)
    handleHashChange()
  })
  onBeforeUnmount(() => {
    accessRequest++
    window.removeEventListener('hashchange', handleHashChange)
  })
  return { recordingSrc, recordingRegion, accessRecoveryMessage, unlockRecording, openRecording }
}
