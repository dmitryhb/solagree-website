import { getPortalErrorStatusCode, PortalApiConfigurationError, PortalRequestError } from './errors'

export const DEFAULT_PORTAL_REQUEST_TIMEOUT_MS = 15_000
export const MAX_PORTAL_REQUEST_TIMEOUT_MS = 60_000

/** Caller cancellation and a finite deadline cover the whole transport operation. */
export interface PortalRequestOptions {
  signal?: AbortSignal
  /** Defaults to 15 seconds. Must be positive and no more than 60 seconds. */
  timeoutMs?: number
}

export interface PortalGetFetchOptions {
  signal?: AbortSignal
  /** Portal calls never retry implicitly, including non-idempotent POSTs. */
  retry?: 0
}

export interface PortalFetchOptions<TBody> extends PortalGetFetchOptions {
  method: 'POST'
  body: TBody
}

/** Existing body-specific injected fetchers remain compatible. */
export type PortalFetcher<TBody> = <TResponse>(
  request: string,
  options: PortalFetchOptions<TBody>
) => Promise<TResponse>

/** The optional second argument keeps existing one-argument lookup fetchers valid. */
export type PortalGetFetcher = <TResponse>(request: string, options?: PortalGetFetchOptions) => Promise<TResponse>

const isAbortError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false
  return ('name' in error && error.name === 'AbortError')
    || ('cause' in error && error.cause !== error && isAbortError(error.cause))
}

/**
 * Owns one deadline, one caller listener and one attempt, even if an injected
 * fetcher ignores AbortSignal. The losing promise stays observed after we stop
 * waiting. HTTP errors retain their status/message for existing domain callers.
 */
export const runPortalRequest = async <TResponse>(
  perform: (signal: AbortSignal) => Promise<TResponse>,
  options: PortalRequestOptions
): Promise<TResponse> => {
  const timeoutMs = options.timeoutMs ?? DEFAULT_PORTAL_REQUEST_TIMEOUT_MS
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > MAX_PORTAL_REQUEST_TIMEOUT_MS) {
    throw new PortalApiConfigurationError('Portal API timeout must be a positive number no greater than 60000 milliseconds.')
  }
  if (options.signal?.aborted) throw new PortalRequestError('aborted', options.signal.reason)

  const controller = new AbortController()
  let cancellation: PortalRequestError | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let onAbort: (() => void) | undefined
  const interrupted = new Promise<never>((_resolve, reject) => {
    const cancel = (kind: 'aborted' | 'timeout', cause?: unknown) => {
      if (cancellation) return
      cancellation = new PortalRequestError(kind, cause)
      controller.abort(cancellation)
      reject(cancellation)
    }
    onAbort = () => cancel('aborted', options.signal?.reason)
    options.signal?.addEventListener('abort', onAbort, { once: true })
    timer = setTimeout(() => cancel('timeout'), timeoutMs)
  })

  try {
    return await Promise.race([
      Promise.resolve().then(() => {
        if (cancellation) throw cancellation
        return perform(controller.signal)
      }),
      interrupted
    ])
  } catch (error) {
    if (cancellation) throw cancellation
    if (error instanceof PortalRequestError || getPortalErrorStatusCode(error) !== null) throw error
    throw new PortalRequestError(isAbortError(error) ? 'aborted' : 'network', error)
  } finally {
    clearTimeout(timer)
    if (onAbort) options.signal?.removeEventListener('abort', onAbort)
  }
}

/** Shared GET boundary, using the same injectable contract as POST services. */
export const fetchFromPortal = <TResponse>(
  request: string,
  options: PortalRequestOptions & { fetcher: PortalGetFetcher }
): Promise<TResponse> => runPortalRequest(
  signal => options.fetcher<TResponse>(request, { signal, retry: 0 }),
  options
)
