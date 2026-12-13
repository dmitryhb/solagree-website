import type {
  InitialConsultBookingEvent,
  InitialConsultBookingTrackingContext
} from '#shared/initial-consult-booking'
import { getInitialConsultBookingTrackingContext } from '#shared/initial-consult-booking'
import { isRecord } from './guards'
import { isInitialConsultBookingUid, isInitialConsultQuizToken } from './initial-consult-quiz-values'

export const initialConsultCalOrigin = 'https://solagree.cal.com'
export const initialConsultCalEmbedScriptUrl = `${initialConsultCalOrigin}/embed.js`

/** Allows the existing marketing context and the separately supplied opaque quiz reference. */
export const serializeCalBookingContext = (
  context: InitialConsultBookingTrackingContext,
  quizReference?: string
): Record<string, string> => {
  const config = getInitialConsultBookingTrackingContext(context)
  const journeyId = (context as InitialConsultBookingTrackingContext & { journey_id?: unknown }).journey_id
  return {
    ...config,
    ...(typeof journeyId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(journeyId)
      ? { 'metadata[journey_id]': journeyId.toLowerCase() } : {}),
    ...(isInitialConsultQuizToken(quizReference) ? { 'metadata[initial_consult_quiz_ref]': quizReference } : {})
  }
}

/** Cal.com listener registration used by the inline booking embed. */
export interface CalComEmbedListener {
  action: 'linkReady' | 'linkFailed'
  callback: () => void
}

/** Cal.com inline configuration for one Initial Consult booking option. */
export interface CalComEmbedInlineOptions {
  calLink: string
  elementOrSelector: HTMLElement
  config: Record<string, string>
}

/** Cal.com UI options that defer static event details to the Solagree sidebar. */
export interface CalComEmbedUiOptions {
  hideEventTypeDetails: true
  showTimezoneWhenEventDetailsHidden: true
  layout: 'month_view'
}

/** Minimal Cal.com namespace API required to render and clean up an inline booking embed. */
export interface CalComEmbedNamespace {
  (method: 'on' | 'off', options: CalComEmbedListener): void
  (method: 'ui', options: CalComEmbedUiOptions): void
  (method: 'inline', options: CalComEmbedInlineOptions): void
}

/** Minimal Cal.com client API required to initialize a namespaced inline booking embed. */
export interface CalComEmbedClient {
  (method: 'init', namespace: string, options: { origin: string }): void
  ns: Record<string, CalComEmbedNamespace | undefined>
}

/** Creates a Cal.com client, allowing the embed lifecycle to be verified without loading Cal.com. */
export type CreateCalComEmbedClient = () => CalComEmbedClient

/** Dependencies notified only for callbacks from the current Cal.com embed mount. */
export interface CalComBookingEmbedCallbacks {
  onReady: () => void
  onFailed: () => void
  onBookingConfirmed?: (bookingUid: string) => void
}

/** Coordinates a single active Cal.com iframe and prevents stale provider callbacks after a selection change. */
export interface CalComBookingEmbedController {
  mount: (options: {
    event: InitialConsultBookingEvent
    host: HTMLElement
    trackingContext: InitialConsultBookingTrackingContext
    quizReference?: string
  }) => number
  isActive: (mountId: number) => boolean
  unmount: () => void
}

/**
 * Creates a controller that clears and detaches the previous Cal.com iframe before mounting a new event.
 * Provider callbacks from superseded mounts are ignored, so an old iframe cannot overwrite current UI state.
 */
export const createCalComBookingEmbedController = (
  createClient: CreateCalComEmbedClient,
  callbacks: CalComBookingEmbedCallbacks
): CalComBookingEmbedController => {
  let activeMountId = 0
  let detachListeners: (() => void) | undefined

  const unmount = (): void => {
    activeMountId += 1
    detachListeners?.()
    detachListeners = undefined
  }

  const mount: CalComBookingEmbedController['mount'] = ({ event, host, trackingContext, quizReference }) => {
    unmount()
    host.replaceChildren()

    const mountId = activeMountId
    const client = createClient()
    const namespace = `solagree-initial-consult-${event.id}-${mountId}`

    client('init', namespace, { origin: initialConsultCalOrigin })

    const namespacedClient = client.ns[namespace]

    if (!namespacedClient) {
      throw new Error('Cal.com did not initialize the booking namespace.')
    }

    const notifyReady = (): void => {
      if (mountId === activeMountId) {
        callbacks.onReady()
      }
    }
    const notifyFailed = (): void => {
      if (mountId === activeMountId) {
        callbacks.onFailed()
      }
    }

    // The local SDK's namespaced CustomEvent omits MessageEvent origin and source.
    // Use the raw envelope and bind it to this mount's attached inline iframe.
    const messageTarget = isInitialConsultQuizToken(quizReference) && callbacks.onBookingConfirmed
      ? host.ownerDocument.defaultView : null
    const onMessage = (message: MessageEvent<unknown>) => {
      if (mountId !== activeMountId || message.origin !== initialConsultCalOrigin || !message.source) return
      const frame = host.querySelector<HTMLIFrameElement>(`iframe[name="cal-embed=${namespace}"]`)
      if (!frame?.isConnected || frame.contentWindow !== message.source || !frame.src.startsWith(`${initialConsultCalOrigin}/`)) return

      const payload = message.data
      if (
        !isRecord(payload) || payload.fullType !== `CAL:${namespace}:bookingSuccessfulV2`
        || !isRecord(payload.data) || !isInitialConsultBookingUid(payload.data.uid)
      ) return
      callbacks.onBookingConfirmed?.(payload.data.uid)
    }

    namespacedClient('on', { action: 'linkReady', callback: notifyReady })
    namespacedClient('on', { action: 'linkFailed', callback: notifyFailed })
    detachListeners = () => {
      messageTarget?.removeEventListener('message', onMessage)
      namespacedClient('off', { action: 'linkReady', callback: notifyReady })
      namespacedClient('off', { action: 'linkFailed', callback: notifyFailed })
    }
    messageTarget?.addEventListener('message', onMessage)
    namespacedClient('ui', {
      hideEventTypeDetails: true,
      showTimezoneWhenEventDetailsHidden: true,
      layout: 'month_view'
    })
    namespacedClient('inline', {
      calLink: event.eventPath,
      elementOrSelector: host,
      config: serializeCalBookingContext(trackingContext, quizReference)
    })

    return mountId
  }

  const isActive = (mountId: number): boolean => mountId === activeMountId

  return { mount, isActive, unmount }
}
