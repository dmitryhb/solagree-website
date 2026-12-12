export interface HostAnalyticsOptions {
  enabled: boolean
  namespace: string
  trackingId?: string
}

export interface HostBridgeOptions {
  postMessage: boolean
  targetOrigin?: string
}

export interface HostCtaTargetConfig {
  href: string
  trackingId?: string
  target?: '_self' | '_blank'
  rel?: string
}

export interface HostRuntimeConfig<
  TMode extends string,
  TDisplay extends object,
  TActionId extends string
> {
  hostId: string
  mode: TMode
  display: TDisplay
  analytics: HostAnalyticsOptions
  bridge: HostBridgeOptions
  ctas: Partial<Record<TActionId, HostCtaTargetConfig>>
}

export interface HostConfigInput<
  TMode extends string,
  TDisplay extends object,
  TActionId extends string
> {
  hostId?: string
  mode?: TMode
  display?: Partial<TDisplay>
  analytics?: Partial<HostAnalyticsOptions>
  bridge?: Partial<HostBridgeOptions>
  ctas?: Partial<Record<TActionId, Partial<HostCtaTargetConfig>>>
}

export interface HostEventContext<TMode extends string> {
  hostId: string
  mode: TMode
  sessionId: string
  trackingId?: string
  timestamp: string
}

export interface HostConfigAdapter<
  TMode extends string,
  TDisplay extends object,
  TActionId extends string
> {
  defaults: HostRuntimeConfig<TMode, TDisplay, TActionId>
}

export interface HostDispatchEnvironment {
  isClient: boolean
  isParentWindow: boolean
  postMessage: (message: unknown, targetOrigin: string) => void
}
