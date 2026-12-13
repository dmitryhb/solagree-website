import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { confirmInitialConsultQuizAttempt, issueInitialConsultQuizAttempt } from '../app/services/initial-consult-quiz-api'
import type { InitialConsultQuizAttemptRequest } from '../shared/contracts/initial-consult-quiz'

const origin = 'https://portal.example.test'
const attempt = {
  reference: 'R'.repeat(43),
  confirmationToken: 'C'.repeat(43),
  expiresAt: '2026-12-13T11:00:00.000Z'
}
const request: InitialConsultQuizAttemptRequest = {
  attemptId: '4ba9e37c-03f8-4c33-aa87-713be5441dc6',
  source: 'quiz',
  quizAnswers: [{ questionId: 'state', question: 'Where will your divorce be filed?', value: 'NC', answerLabels: ['North Carolina'] }]
}
const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-13T09:00:00.000Z'))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const issue = (signal = new AbortController().signal) => issueInitialConsultQuizAttempt(origin, request, signal)

describe('quiz intake transport', () => {
  it('sends one bounded body to the dedicated origin and excludes credentials, referrers and redirects', async () => {
    fetchMock.mockResolvedValueOnce(Response.json(attempt, { status: 201 }))
    await expect(issue()).resolves.toEqual(attempt)
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(`${origin}/api/initial-consult/quiz-attempts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: expect.any(AbortSignal)
    })
  })

  it.each([
    ['unknown fields', { ...attempt, quizAnswers: [] }],
    ['invalid token', { ...attempt, confirmationToken: 'short' }],
    ['reused token', { ...attempt, confirmationToken: attempt.reference }],
    ['noncanonical ISO timestamp', { ...attempt, expiresAt: '2026-12-13T11:00:00Z' }],
    ['expiry', { ...attempt, expiresAt: '2026-12-13T09:00:00.000Z' }]
  ])('ignores a success response with %s', async (_label, payload) => {
    fetchMock.mockResolvedValueOnce(Response.json(payload))
    await expect(issue()).resolves.toBeNull()
  })

  it('cancels oversized or unexpected response streams without reading the whole body', async () => {
    const encoder = new TextEncoder()
    const cancel = vi.fn()
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('x'.repeat(1025)))
      },
      cancel
    })
    fetchMock.mockResolvedValueOnce(new Response(body, {
      headers: { 'Content-Type': 'application/json', 'Content-Length': '8' }
    }))
    await expect(issue()).resolves.toBeNull()
    expect(cancel).toHaveBeenCalledOnce()

    for (const response of [
      new Response('invalid json', { headers: { 'Content-Type': 'application/json' } }),
      new Response(JSON.stringify(attempt), { headers: { 'Content-Type': 'text/html' } }),
      Response.json(attempt, { status: 409 }),
      Response.json(attempt, { headers: { 'Content-Length': '1025' } })
    ]) {
      fetchMock.mockResolvedValueOnce(response)
      await expect(issue()).resolves.toBeNull()
    }
  })

  it('bounds outgoing bodies and fails safely on timeout or local abort', async () => {
    await expect(issueInitialConsultQuizAttempt(origin, {
      ...request, quizAnswers: [{ ...request.quizAnswers[0]!, question: 'é'.repeat(4096) }]
    }, new AbortController().signal)).resolves.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()

    fetchMock.mockImplementation((_url, options) => new Promise((_resolve, reject) => {
      options?.signal?.addEventListener('abort', () => reject(new Error('synthetic aborted fetch')), { once: true })
    }))
    await expect(issue()).resolves.toBeNull()
    const local = new AbortController()
    const canceled = issue(local.signal)
    local.abort()
    await expect(canceled).resolves.toBeNull()
  })

  it('sends only confirmation data and never parses its response body', async () => {
    const body = new ReadableStream({ cancel: vi.fn() })
    const cancel = vi.spyOn(body, 'cancel')
    fetchMock.mockResolvedValueOnce(new Response(body, { status: 200 }))
    const signal = new AbortController().signal
    await confirmInitialConsultQuizAttempt(origin, { bookingUid: 'javascript:unsafe', confirmationToken: attempt.confirmationToken }, signal)
    expect(fetchMock).not.toHaveBeenCalled()
    await confirmInitialConsultQuizAttempt(origin, { bookingUid: 'an_original_uid', confirmationToken: attempt.confirmationToken }, signal)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]![0]).toBe(`${origin}/api/initial-consult/quiz-attempts/confirm`)
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({
      bookingUid: 'an_original_uid', confirmationToken: attempt.confirmationToken
    })
    expect(cancel).toHaveBeenCalledOnce()
  })
})
