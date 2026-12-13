import { flushPromises, mount } from '@vue/test-utils'
import * as Vue from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import QuizSection from '../app/components/quiz/QuizSection.vue'
import QuizCardShell from '../app/components/quiz/QuizCardShell.vue'
import QuizResultState from '../app/components/quiz/QuizResultState.vue'
import QuizPrimaryAction from '../app/components/quiz/QuizPrimaryAction.vue'
import QuizBackButton from '../app/components/quiz/QuizBackButton.vue'
import SolagreeQuizEmbed from '../app/components/quiz/SolagreeQuizEmbed.vue'
import { useInitialConsultBookingQuiz } from '../app/composables/useInitialConsultBookingQuiz'
import { useQuizHost } from '../app/composables/useQuizHost'
import { useQuizSession } from '../app/composables/useQuizSession'
import { solagreeQuizStorageKey } from '../app/data/quiz'
import { navigateToInitialConsultFromQuiz } from '../app/services/initial-consult-quiz-navigation'
import CalComBookingEmbed from '../app/components/consult/CalComBookingEmbed.vue'
import BookingRoute from '../app/pages/book-a-solagree-consult/index.vue'
import type { CalComEmbedInlineOptions } from '../app/utils/calcom-booking-embed'

const mounts = vi.hoisted(() => [] as { frame: HTMLIFrameElement, config: Record<string, string>, namespace: string }[])
const calInline = vi.hoisted(() => ({
  delayed: false,
  queue: [] as (() => void)[]
}))
vi.mock('@calcom/embed-snippet', () => ({
  default: () => {
    const client = (_method: string, namespace: string) => {
      client.ns[namespace] = (method: string, { elementOrSelector, config }: CalComEmbedInlineOptions) => {
        if (method !== 'inline') return
        const appendFrame = () => {
          const frame = document.createElement('iframe')
          frame.name = `cal-embed=${namespace}`
          // Model the provider URL without making a network request.
          const url = new URL('https://solagree.cal.com/initial-consult/embed')
          url.search = new URLSearchParams(config).toString()
          Object.defineProperty(frame, 'src', { value: url.href })
          elementOrSelector.appendChild(frame)
          mounts.push({ frame, config, namespace })
        }
        if (calInline.delayed) calInline.queue.push(appendFrame)
        else appendFrame()
      }
    }
    client.ns = {} as Record<string, (method: string, options: CalComEmbedInlineOptions) => void>
    return client
  }
}))

const bookingPath = '/book-a-solagree-consult'
const portal = 'https://portal.example.test'
const answers = {
  state: 'NC',
  children: 'no',
  financialScreener: 'no',
  spouseContact: 'cannot-find',
  legalAdvice: 'no',
  paymentReadiness: 'ready-now'
} as const
const attempt = {
  reference: 'R'.repeat(43),
  confirmationToken: 'C'.repeat(43),
  expiresAt: '2026-12-13T11:00:00.000Z'
}

const fetchMock = vi.fn<typeof fetch>()
const trackEvent = vi.fn()
const disposals: Array<() => void> = []
let router: Router
let enabled: boolean

const stub = Vue.defineComponent({ render: () => Vue.h('div') })
const questionStub = Vue.defineComponent({
  emits: ['single-change'],
  render: () => Vue.h('div')
})

beforeEach(() => {
  enabled = true
  router = createRouter({
    history: createMemoryHistory(),
    routes: ['/quiz', '/quiz/embed', bookingPath, '/other'].map(path => ({ path, component: stub }))
  })
  window.localStorage.clear()
  mounts.length = 0
  calInline.delayed = false
  calInline.queue.length = 0
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-13T09:00:00.000Z'))
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal('useRouter', () => router)
  vi.stubGlobal('useRoute', () => router.currentRoute.value)
  vi.stubGlobal('useRuntimeConfig', () => ({
    public: {
      initialConsultQuizEnabled: enabled,
      initialConsultBooking: {
        firstAvailableEventPath: 'initial-consults/initial-consult',
        tajEventPath: 'initial-consults/taj',
        stacieEventPath: 'initial-consults/stacie'
      },
      portalApiBaseUrl: portal,
      solagreeQuiz: { analytics: { enabled: true } }
    }
  }))
  vi.stubGlobal('useGoogleAnalytics', () => ({ trackEvent }))
  vi.stubGlobal('useQuizSession', useQuizSession)
  vi.stubGlobal('useQuizHost', useQuizHost)
  for (const [name, value] of Object.entries(Vue)) vi.stubGlobal(name, value)
  fetchMock.mockReset()
  fetchMock.mockImplementation(async () => Response.json(attempt))
  vi.stubGlobal('fetch', fetchMock)
  trackEvent.mockClear()
})

afterEach(() => {
  disposals.splice(0).reverse().forEach(dispose => dispose())
  window.localStorage.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const mountQuiz = async (embedded = false, href?: string, target?: '_blank' | '_self') => {
  await router.push(embedded ? '/quiz/embed?ref=rivera-mediation' : '/quiz')
  const wrapper = mount(embedded ? SolagreeQuizEmbed : QuizSection, {
    props: { hostConfig: href ? { ctas: { 'solagree-consult': { href, target } } } : undefined },
    global: {
      components: {
        QuizCardShell,
        QuizResultState,
        QuizQuestionBlock: questionStub,
        QuizPrimaryAction,
        QuizBackButton
      },
      stubs: { NuxtLink: true, QuizProgressMeter: true, QuizExplainer: true }
    }
  })
  disposals.push(() => wrapper.unmount())
  await Vue.nextTick()
  const finish = async (from = 0, lastAnswer = answers.paymentReadiness as string) => {
    for (const [questionId, value] of Object.entries(answers).slice(from)) {
      wrapper.getComponent(questionStub).vm.$emit('single-change', {
        questionId,
        value: questionId === 'paymentReadiness' ? lastAnswer : value
      })
      await Vue.nextTick()
      await wrapper.getComponent(QuizPrimaryAction).trigger('click')
    }
  }
  const link = () => wrapper.get<HTMLAnchorElement>('.quiz-result-state__cta--primary').element
  return {
    finish,
    link,
    back: () => wrapper.getComponent(QuizBackButton).trigger('click'),
    reset: () => wrapper.get('.quiz-result-state__cta--secondary').trigger('click')
  }
}

const click = (anchor: HTMLAnchorElement, options?: MouseEventInit) => {
  let intercepted = false
  anchor.addEventListener('click', event => {
    intercepted = event.defaultPrevented
    // Keep jsdom on the test document even for ordinary browser navigation.
    event.preventDefault()
  }, { once: true })
  anchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...options }))
  return intercepted
}

const mountBooking = () => {
  let booking: ReturnType<typeof useInitialConsultBookingQuiz>
  const wrapper = mount(Vue.defineComponent({
    setup() {
      booking = useInitialConsultBookingQuiz()
      return () => Vue.h('div')
    }
  }))
  disposals.push(() => wrapper.unmount())
  return booking!
}

describe('visitor quiz to Initial Consult booking', () => {
  it('uses the ordinary result link when capture is disabled', async () => {
    enabled = false
    const quiz = await mountQuiz()
    await quiz.finish()
    expect(quiz.link().getAttribute('href')).toBe(bookingPath)
    expect(click(quiz.link())).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
    await router.push(bookingPath)
    expect(mountBooking().reference.value).toBeUndefined()
  })

  it.each(['malformed JSON', 'denied storage reads'])('captures only a fresh quiz after %s', async (failure) => {
    const savedResult = JSON.stringify({
      version: 2, phase: 'result', currentQuestionId: 'paymentReadiness', answers: { ...answers, state: 'CA' }
    })
    window.localStorage.setItem(solagreeQuizStorageKey, failure === 'malformed JSON' ? savedResult.slice(0, -1) : savedResult)
    const readStorage = vi.spyOn(Storage.prototype, 'getItem')
    if (failure === 'denied storage reads') {
      readStorage.mockImplementation(() => { throw new DOMException('Storage access denied', 'SecurityError') })
    }

    const quiz = await mountQuiz()
    expect(readStorage).toHaveBeenCalledWith(solagreeQuizStorageKey)
    if (failure === 'malformed JSON') expect(window.localStorage.getItem(solagreeQuizStorageKey)).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
    await quiz.finish()
    expect(fetchMock).not.toHaveBeenCalled()

    expect(click(quiz.link())).toBe(true)
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe(bookingPath)
    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, options] = fetchMock.mock.calls[0]!
    expect(url).toBe(`${portal}/api/initial-consult/quiz-attempts`)
    expect(JSON.parse(String(options?.body))).toMatchObject({
      quizAnswers: Object.entries(answers).map(([questionId, value]) => ({ questionId, value }))
    })
    expect(mountBooking().reference.value).toBe(attempt.reference)
  })

  it.each([false, true])('captures one live result and consumes it on one booking visit (embedded: %s)', async (embedded) => {
    const quiz = await mountQuiz(embedded)
    await quiz.finish()
    const link = quiz.link()
    const expected = embedded ? `${bookingPath}?ref=rivera-mediation` : bookingPath
    expect(link.getAttribute('href')).toBe(expected)

    expect(click(link, { metaKey: true })).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(click(link)).toBe(true)
    expect(click(link)).toBe(true)
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe(expected)
    expect(router.options.history.state).not.toHaveProperty('reference')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0]!
    expect(url).toBe(`${portal}/api/initial-consult/quiz-attempts`)
    expect(JSON.parse(String(options?.body))).toEqual({
      attemptId: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i),
      source: 'quiz',
      quizAnswers: Object.entries(answers).map(([questionId, value]) => ({
        questionId, value, question: expect.any(String), answerLabels: [expect.any(String)]
      }))
    })
    expect(trackEvent.mock.calls.filter(([name]) => name === 'quiz_cta_clicked')).toHaveLength(2)
    expect(JSON.stringify(trackEvent.mock.calls)).not.toMatch(/cannot-find|confirmationToken|quizAnswers|tag_ids/)
    for (const boundary of [router.options.history.state, trackEvent.mock.calls, window.localStorage, window.sessionStorage]) {
      const serialized = JSON.stringify(boundary)
      expect(serialized).not.toContain(attempt.reference)
      expect(serialized).not.toContain(attempt.confirmationToken)
    }

    const booking = mountBooking()
    expect(booking.reference.value).toBe(attempt.reference)
    expect(mountBooking().reference.value).toBeUndefined()
    booking.confirm('invalid/uid')
    booking.confirm('original_booking-1')
    booking.confirm('another-booking')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1]![0]).toBe(`${portal}/api/initial-consult/quiz-attempts/confirm`)
    expect(JSON.parse(String(fetchMock.mock.calls[1]![1]?.body))).toEqual({
      bookingUid: 'original_booking-1', confirmationToken: attempt.confirmationToken
    })
    expect(booking.reference.value).toBe(attempt.reference)

    router.back()
    await flushPromises()
    expect(booking.reference.value).toBeUndefined()
    expect(click(link)).toBe(false)
    router.forward()
    await flushPromises()
    expect(mountBooking().reference.value).toBeUndefined()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('skips restored results, even after returning to the last question and finishing it without edits', async () => {
    window.localStorage.setItem(solagreeQuizStorageKey, JSON.stringify({
      version: 2, phase: 'result', currentQuestionId: 'paymentReadiness', answers
    }))
    const quiz = await mountQuiz()
    expect(click(quiz.link())).toBe(false)
    await quiz.back()
    await quiz.finish(5)
    expect(click(quiz.link())).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
    await router.push(bookingPath)
    expect(mountBooking().reference.value).toBeUndefined()
  })

  it('captures an in-progress restore finished live and creates a fresh attempt after an edit', async () => {
    const { paymentReadiness: _omitted, ...remaining } = answers
    window.localStorage.setItem(solagreeQuizStorageKey, JSON.stringify({
      version: 2, phase: 'question', currentQuestionId: 'paymentReadiness', answers: remaining
    }))
    const quiz = await mountQuiz()
    await quiz.finish(5)
    expect(click(quiz.link())).toBe(true)
    await flushPromises()
    expect(router.currentRoute.value.path).toBe(bookingPath)
    router.back()
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/quiz')
    expect(click(quiz.link())).toBe(false)

    await quiz.back()
    await quiz.finish(5, 'not-ready')
    expect(click(quiz.link())).toBe(true)
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const requests = fetchMock.mock.calls.map(([, options]) => JSON.parse(String(options?.body)))
    expect(requests[0].attemptId).not.toBe(requests[1].attemptId)
    expect(requests[1].quizAnswers.at(-1)).toMatchObject({ value: 'not-ready' })
    await router.push('/other')
    await router.push(bookingPath)
    expect(mountBooking().reference.value).toBeUndefined()
  })

  it.each([
    ['https://outside.example.test/book-a-solagree-consult', undefined],
    [`${bookingPath}?arbitrary=override`, undefined],
    [`${bookingPath}#fragment`, undefined],
    [bookingPath, '_blank']
  ] as const)('leaves unsafe or different-context overrides to the anchor (%s %s)', async (href, target) => {
    const quiz = await mountQuiz(false, href, target)
    await quiz.finish()
    expect(quiz.link().getAttribute('href')).toBe(href)
    expect(click(quiz.link())).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each(['pagehide', 'popstate', 'storage', 'expiry'])('discards a live result made stale by %s', async (cause) => {
    const quiz = await mountQuiz()
    await quiz.finish()
    if (cause === 'storage') {
      window.dispatchEvent(new StorageEvent('storage', { key: solagreeQuizStorageKey }))
    } else if (cause === 'expiry') {
      vi.mocked(Date.now).mockReturnValue(Date.now() + 30 * 60 * 1000)
    } else {
      window.dispatchEvent(new Event(cause))
    }
    expect(click(quiz.link())).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('uses ordinary booking after an intake outage', async () => {
    fetchMock.mockRejectedValueOnce(new Error('synthetic unavailable intake'))
    const quiz = await mountQuiz()
    await quiz.finish()
    expect(click(quiz.link())).toBe(true)
    await flushPromises()
    expect(router.currentRoute.value.path).toBe(bookingPath)
    expect(mountBooking().reference.value).toBeUndefined()
  })

  it('does not attach a late intake result after another navigation wins', async () => {
    let respond: (response: Response) => void = () => {}
    fetchMock.mockImplementationOnce(() => new Promise(resolve => { respond = resolve }))
    const quiz = await mountQuiz()
    await quiz.finish()
    expect(click(quiz.link())).toBe(true)
    await flushPromises()
    await router.push(bookingPath)
    const booking = mountBooking()
    respond(Response.json(attempt))
    await flushPromises()
    expect(fetchMock.mock.calls[0]![1]?.signal?.aborted).toBe(true)
    expect(booking.reference.value).toBeUndefined()
  })

  it('cancels the pending navigation when the visitor resets the quiz', async () => {
    let respond: (response: Response) => void = () => {}
    fetchMock.mockImplementationOnce(() => new Promise(resolve => { respond = resolve }))
    const quiz = await mountQuiz()
    await quiz.finish()
    expect(click(quiz.link())).toBe(true)
    await flushPromises()
    await quiz.reset()
    respond(Response.json(attempt))
    await flushPromises()
    expect(fetchMock.mock.calls[0]![1]?.signal?.aborted).toBe(true)
    expect(router.currentRoute.value.path).toBe('/quiz')
    await router.push(bookingPath)
    expect(mountBooking().reference.value).toBeUndefined()
  })

  it('respects a rejected navigation and does not leave a handoff for a later visit', async () => {
    const quiz = await mountQuiz()
    await quiz.finish()
    const stop = router.beforeResolve(to => to.path !== bookingPath)
    expect(click(quiz.link())).toBe(true)
    await flushPromises()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe('/quiz')
    expect(click(quiz.link())).toBe(false)
    stop()
    await router.push(bookingPath)
    expect(mountBooking().reference.value).toBeUndefined()
  })

  it('does not attach when a concurrent push to the same URL supersedes the originating push', async () => {
    await router.push('/quiz')
    let release: () => void = () => {}
    let entered: () => void = () => {}
    const gateEntered = new Promise<void>(resolve => { entered = resolve })
    let first = true
    router.beforeEach(async () => {
      if (!first) return
      first = false
      entered()
      await new Promise<void>(resolve => { release = resolve })
    })
    const original = navigateToInitialConsultFromQuiz(router, bookingPath, async () => attempt, new AbortController().signal)
    await gateEntered
    await router.push(bookingPath)
    release()
    await original
    expect(mountBooking().reference.value).toBeUndefined()
  })

  it('clears an unclaimed handoff on pagehide and ignores subsequent history restoration', async () => {
    await router.push('/quiz')
    await navigateToInitialConsultFromQuiz(router, bookingPath, async () => attempt, new AbortController().signal)
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new Event('pageshow'))
    expect(mountBooking().reference.value).toBeUndefined()
  })
})

describe('quiz reference in the Cal embed', () => {
  const origin = 'https://solagree.cal.com'
  const tracking = {
    journey_id: '7923c6cd-8c69-44d8-8a14-cf4422f067ee',
    ref: 'rivera-mediation',
    confirmationToken: attempt.confirmationToken,
    proof: 'private-proof',
    'metadata[initial_consult_quiz_ref]': 'forged'
  }
  const bookingEvent = { id: 'first-available', label: 'First Available', eventPath: 'initial-consults/zoom' } as const
  const expectedMarketing = { 'metadata[journey_id]': tracking.journey_id, ref: tracking.ref }

  it('lets delayed Cal commands mount only the latest calendar into the live page', async () => {
    calInline.delayed = true
    const wrapper = mount(CalComBookingEmbed, {
      attachTo: document.body,
      props: { event: bookingEvent, trackingContext: {} }
    })
    disposals.push(() => wrapper.unmount())
    const firstHost = wrapper.get('.calcom-booking-embed__frame').element
    expect(calInline.queue).toHaveLength(1)

    await wrapper.setProps({ trackingContext: tracking, quizReference: attempt.reference })
    await Vue.nextTick()
    expect(calInline.queue).toHaveLength(2)
    expect(mounts).toHaveLength(0)

    // The SDK drains inline commands with the elements they captured before it loaded.
    calInline.queue.splice(0).forEach(appendFrame => appendFrame())
    expect(mounts).toHaveLength(2)
    const ordinary = mounts[0]!
    const current = mounts[1]!
    expect(wrapper.findAll('iframe').map(frame => frame.element)).toEqual([current.frame])
    expect(ordinary.frame.parentElement).toBe(firstHost)
    expect(ordinary.frame.isConnected).toBe(false)
    expect(current.frame.isConnected).toBe(true)
    expect(current.frame.name).toBe(`cal-embed=${current.namespace}`)
    expect(ordinary.config).toEqual({})
    expect(current.config).toEqual({ ...expectedMarketing, 'metadata[initial_consult_quiz_ref]': attempt.reference })
    expect(new URL(current.frame.src).searchParams.get('metadata[initial_consult_quiz_ref]')).toBe(attempt.reference)

    const success = (namespace: string) => {
      window.dispatchEvent(new MessageEvent('message', {
        origin,
        source: current.frame.contentWindow,
        data: { fullType: `CAL:${namespace}:bookingSuccessfulV2`, data: { uid: 'delayed_booking' } }
      }))
    }
    success(ordinary.namespace)
    expect(wrapper.emitted('bookingConfirmed')).toBeUndefined()
    success(current.namespace)
    expect(wrapper.emitted('bookingConfirmed')).toEqual([['delayed_booking']])
  })

  it('restores a claimed booking visit from the page cache with a new ordinary frame', async () => {
    const quiz = await mountQuiz(true)
    await quiz.finish()
    expect(click(quiz.link())).toBe(true)
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe(`${bookingPath}?ref=${tracking.ref}`)

    vi.stubGlobal('useSolagreeSeo', vi.fn())
    vi.stubGlobal('useState', () => Vue.ref(tracking.journey_id))
    const wrapper = mount(BookingRoute, {
      attachTo: document.body,
      global: { stubs: { SiteFooter: true } }
    })
    disposals.push(() => wrapper.unmount())
    await flushPromises()
    const original = mounts.at(-1)!
    const originalSource = original.frame.contentWindow
    expect(original.config).toEqual({ ...expectedMarketing, 'metadata[initial_consult_quiz_ref]': attempt.reference })
    expect(new URL(original.frame.src).searchParams.get('metadata[initial_consult_quiz_ref]')).toBe(attempt.reference)
    const countBeforeRestore = mounts.length
    const calendar = wrapper.getComponent(CalComBookingEmbed)
    const success = (source: MessageEventSource | null, namespace: string) => {
      window.dispatchEvent(new MessageEvent('message', {
        source,
        origin,
        data: { fullType: `CAL:${namespace}:bookingSuccessfulV2`, data: { uid: 'stale_booking' } }
      }))
    }

    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }))
    await flushPromises()
    expect(mounts).toHaveLength(countBeforeRestore)
    expect(original.frame.isConnected).toBe(true)

    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    success(originalSource, original.namespace)
    expect(calendar.emitted('bookingConfirmed')).toBeUndefined()
    await flushPromises()

    const restored = mounts.at(-1)!
    expect(mounts).toHaveLength(countBeforeRestore + 1)
    expect(original.frame.isConnected).toBe(false)
    expect(restored.frame.isConnected).toBe(true)
    expect(restored.config).toEqual(expectedMarketing)
    expect(new URL(restored.frame.src).searchParams.has('metadata[initial_consult_quiz_ref]')).toBe(false)
    success(originalSource, original.namespace)
    success(restored.frame.contentWindow, restored.namespace)
    expect(calendar.emitted('bookingConfirmed')).toBeUndefined()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    await flushPromises()
    expect(mounts).toHaveLength(countBeforeRestore + 1)
    expect(restored.frame.isConnected).toBe(true)
  })

  it('only serializes the dedicated reference and accepts a valid UID from the current Cal frame', async () => {
    const wrapper = mount(CalComBookingEmbed, {
      attachTo: document.body,
      props: { event: bookingEvent, trackingContext: tracking, quizReference: attempt.reference }
    })
    disposals.push(() => wrapper.unmount())
    const zoom = mounts[0]!
    expect(zoom.config).toEqual({ ...expectedMarketing, 'metadata[initial_consult_quiz_ref]': attempt.reference })
    const staleSource = zoom.frame.contentWindow
    await wrapper.setProps({ event: { ...bookingEvent, eventPath: 'initial-consults/phone' } })
    await flushPromises()
    const phone = mounts[1]!
    expect(phone.config).toEqual(zoom.config)
    expect(zoom.frame.isConnected).toBe(false)
    const other = document.createElement('iframe')
    document.body.appendChild(other)
    disposals.push(() => other.remove())

    const message = (options?: { source?: MessageEventSource | null, origin?: string, action?: string, uid?: unknown }) => {
      window.dispatchEvent(new MessageEvent('message', {
        source: options?.source === undefined ? phone.frame.contentWindow : options.source,
        origin: options?.origin ?? origin,
        data: {
          fullType: options?.action ?? `CAL:${phone.namespace}:bookingSuccessfulV2`,
          data: { uid: options?.uid ?? 'an_original-UID', attendee: 'ignore@example.test' }
        }
      }))
    }
    message({ source: staleSource })
    message({ source: other.contentWindow })
    message({ source: null })
    message({ origin: 'https://app.cal.com' })
    message({ origin: 'https://solagree.cal.com.example.test' })
    message({ action: `CAL:${zoom.namespace}:bookingSuccessfulV2` })
    message({ action: `CAL:${phone.namespace}:bookingSuccessful` })
    message({ action: `CAL:${phone.namespace}:rescheduleBookingSuccessfulV2` })
    message({ action: `CAL:${phone.namespace}:bookingSuccessfulV2:suffix` })
    message({ uid: 'uid/other' })
    message({ uid: 'u'.repeat(101) })
    message({ uid: { uid: 'nested' } })
    window.dispatchEvent(new CustomEvent(`CAL:${phone.namespace}:bookingSuccessfulV2`, { detail: { data: { uid: 'untrusted' } } }))
    expect(wrapper.emitted('bookingConfirmed')).toBeUndefined()
    message()
    expect(wrapper.emitted('bookingConfirmed')).toEqual([['an_original-UID']])

    await wrapper.setProps({ quizReference: undefined, trackingContext: { ...tracking } })
    await flushPromises()
    expect(mounts).toHaveLength(2)
    expect(phone.frame.isConnected).toBe(true)
    message({ uid: 'late_uid' })
    expect(wrapper.emitted('bookingConfirmed')).toEqual([['an_original-UID']])
  })

  it('mounts the ordinary calendar without a handoff and ignores booking callback messages', () => {
    const wrapper = mount(CalComBookingEmbed, {
      attachTo: document.body,
      props: { event: bookingEvent, trackingContext: tracking }
    })
    disposals.push(() => wrapper.unmount())
    const embedded = mounts[0]!
    expect(embedded.config).toEqual(expectedMarketing)
    window.dispatchEvent(new MessageEvent('message', {
      source: embedded.frame.contentWindow,
      origin,
      data: { fullType: `CAL:${embedded.namespace}:bookingSuccessfulV2`, data: { uid: 'ordinary-uid' } }
    }))
    expect(wrapper.emitted('bookingConfirmed')).toBeUndefined()
  })
})
