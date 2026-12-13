import type {
  InitialConsultQuizAttemptRequest,
  InitialConsultQuizAttemptResponse,
  InitialConsultQuizConfirmationRequest
} from '#shared/contracts/initial-consult-quiz'
import { normalizePortalApiBaseUrl } from '~/services/portal/config'
import { isRecord } from '~/utils/guards'
import { isInitialConsultBookingUid, isInitialConsultQuizToken } from '~/utils/initial-consult-quiz-values'

const attemptsPath = '/api/initial-consult/quiz-attempts'
const requestTimeoutMs = 1000
const maxAttemptResponseBytes = 1024

const post = async (
  origin: string,
  path: string,
  data: InitialConsultQuizAttemptRequest | InitialConsultQuizConfirmationRequest,
  maxRequestBytes: number,
  signal: AbortSignal
): Promise<Response | null> => {
  const body = JSON.stringify(data)
  if (new TextEncoder().encode(body).byteLength > maxRequestBytes) return null

  return await fetch(`${normalizePortalApiBaseUrl(origin)}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.any([signal, AbortSignal.timeout(requestTimeoutMs)])
  })
}

const readAttempt = async (response: Response): Promise<unknown> => {
  if (
    !response.ok
    || response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json'
    || Number(response.headers.get('content-length')) > maxAttemptResponseBytes
  ) {
    void response.body?.cancel().catch(() => {})
    return null
  }

  const reader = response.body?.getReader()
  if (!reader) return null

  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let text = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return JSON.parse(text + decoder.decode()) as unknown
      bytes += value.byteLength
      if (bytes > maxAttemptResponseBytes) return null
      text += decoder.decode(value, { stream: true })
    }
  } finally {
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

const parseAttempt = (value: unknown): InitialConsultQuizAttemptResponse | null => {
  if (
    !isRecord(value)
    || Object.keys(value).length !== 3
    || !isInitialConsultQuizToken(value.reference)
    || !isInitialConsultQuizToken(value.confirmationToken)
    || value.reference === value.confirmationToken
    || typeof value.expiresAt !== 'string'
  ) return null

  const expiry = new Date(value.expiresAt)
  if (!(expiry.getTime() > Date.now()) || expiry.toISOString() !== value.expiresAt) return null

  return { reference: value.reference, confirmationToken: value.confirmationToken, expiresAt: value.expiresAt }
}

export const issueInitialConsultQuizAttempt = async (
  origin: string,
  request: InitialConsultQuizAttemptRequest,
  signal: AbortSignal
): Promise<InitialConsultQuizAttemptResponse | null> => {
  try {
    const response = await post(origin, attemptsPath, request, 8 * 1024, signal)
    return response && parseAttempt(await readAttempt(response))
  } catch {
    return null
  }
}

export const confirmInitialConsultQuizAttempt = async (
  origin: string,
  request: InitialConsultQuizConfirmationRequest,
  signal: AbortSignal
): Promise<void> => {
  if (!isInitialConsultBookingUid(request.bookingUid) || !isInitialConsultQuizToken(request.confirmationToken)) return

  try {
    const response = await post(origin, `${attemptsPath}/confirm`, request, 1024, signal)
    void response?.body?.cancel().catch(() => {})
  } catch {
    /* Confirmation is independent of the visible booking. */
  }
}
