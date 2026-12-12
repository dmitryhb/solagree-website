import { useDailyAnalyticsAttempt } from '~/composables/useDailyAnalyticsAttempt'
import type { HostRuntimeConfig } from '~/types/host-integration'
import {
  buildHostEventContext,
  dispatchHostEvent,
  shouldEmitHostEvents
} from '~/utils/host-integration'

type HostConfig = Pick<HostRuntimeConfig<string, object, string>, 'hostId' | 'mode' | 'analytics' | 'bridge'>

interface UseHostRuntimeOptions<TInput, TConfig extends HostConfig, TEvent> {
  namespace: 'solagreeQuiz' | 'solagreeCaseQualifier'
  sessionIdPrefix: string
  resolveConfig: (runtimeConfig?: TInput, overrides?: TInput) => TConfig
  instrument: Parameters<typeof useDailyAnalyticsAttempt>[0]
  eventKeys: { mode: string, sessionId: string }
  hostOptions: {
    hostConfig?: MaybeRefOrGetter<TInput | undefined>
    onEvent?: (event: TEvent) => void
  }
}

/** Provides configuration, event delivery, and attempt capture for a host. */
export const useHostRuntime = <TInput, TConfig extends HostConfig, TEvent>({
  namespace,
  sessionIdPrefix,
  resolveConfig,
  instrument,
  eventKeys,
  hostOptions
}: UseHostRuntimeOptions<TInput, TConfig, TEvent>) => {
  const runtimeConfig = useRuntimeConfig()
  const sessionId = ref(`${sessionIdPrefix}-${Math.random().toString(36).slice(2, 10)}`)
  const hostConfig = computed(() => {
    return resolveConfig(runtimeConfig.public[namespace] as TInput | undefined, toValue(hostOptions.hostConfig))
  })
  const capture = useDailyAnalyticsAttempt(instrument, () => hostConfig.value.analytics.enabled)

  const shouldEmitEvents = () => {
    return shouldEmitHostEvents(hostConfig.value, hostOptions.onEvent)
  }

  const dispatchEvent = (event: TEvent) => {
    dispatchHostEvent(event, hostConfig.value, hostOptions.onEvent)
  }

  const buildEventContext = () => {
    return buildHostEventContext<TConfig['mode']>(hostConfig.value, sessionId.value)
  }

  const buildAnalyticsContext = () => {
    return {
      host_id: hostConfig.value.hostId,
      [eventKeys.mode]: hostConfig.value.mode,
      [eventKeys.sessionId]: sessionId.value,
      tracking_id: hostConfig.value.analytics.trackingId
    }
  }

  return {
    hostConfig,
    sessionId,
    shouldEmitEvents,
    dispatchEvent,
    buildEventContext,
    buildAnalyticsContext,
    capture
  }
}
