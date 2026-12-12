import { prepareWebsiteMarketingSubmission } from '../marketing-origin'
import type { PortalFetchOptions, PortalGetFetchOptions } from './transport'

/** Nuxt adapter only: services own deadlines and cancellation, including injected fetchers. */
export const websitePortalFetcher = async <TResponse>(
  request: string,
  options?: PortalFetchOptions<unknown> | PortalGetFetchOptions
): Promise<TResponse> => {
  options?.signal?.throwIfAborted()
  if (!options || !('body' in options)) return await $fetch(request, { ...options, retry: 0 }) as TResponse
  const endpoint = new URL(request).pathname
  const prepared = await prepareWebsiteMarketingSubmission(endpoint, options.body)
  // Preparing attribution can be asynchronous. Never start a POST after its deadline/cancellation.
  options.signal?.throwIfAborted()
  const response: unknown = await $fetch(request, { ...options, retry: 0, body: prepared.body as Record<string, unknown> })
  if (response && typeof response === 'object' && 'ok' in response && response.ok === true) prepared.complete()
  return response as TResponse
}
