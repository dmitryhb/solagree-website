import { defineComponent, h, nextTick } from 'vue'
import * as Vue from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { solagreeQuizStorageKey } from '../app/data/quiz'
import { solagreeQuizQuestionIds } from '../app/data/quiz-schema'
import type { QuizAnswerMap, QuizHostEvent } from '../app/types/quiz'
import { useQuizHost } from '../app/composables/useQuizHost'
import { useQuizSession } from '../app/composables/useQuizSession'

const describeClient = typeof window !== 'undefined' ? describe : describe.skip

/** One ordered log shared by Google Analytics calls (`ga:`) and host callback events (`host:`). */
const log: string[] = []
const events: QuizHostEvent[] = []
const partnerOrigin = 'https://partner.example.test'
const timestamp = '2026-01-02T03:04:05.000Z'
const describeHost = (event: QuizHostEvent) => {
  const detail = 'questionId' in event
    ? event.questionId
    : 'fromQuestionId' in event ? `${event.fromQuestionId}->${event.toQuestionId}` : 'outcome' in event ? event.outcome : ''
  return `host:${event.type}${detail ? `:${detail}` : ''}`
}
const trackEvent = vi.fn((name: string, params?: Record<string, unknown>) => {
  const detail = params?.outcome
  log.push(`ga:${name}${detail ? `:${String(detail)}` : ''}`)
})

Object.assign(globalThis, {
  ...Vue,
  useGoogleAnalytics: () => ({ trackEvent }),
  useRuntimeConfig: () => ({ public: { solagreeQuiz: { analytics: { enabled: true } } } })
})

type QuizSession = ReturnType<typeof useQuizSession>
type QuizHost = ReturnType<typeof useQuizHost>

const answers = {
  state: 'NC',
  children: 'no',
  financialScreener: 'no',
  spouseContact: 'cannot-find',
  legalAdvice: 'no',
  paymentReadiness: 'ready-now'
} as const

const longerBranch: QuizAnswerMap = {
  ...answers,
  state: 'CA',
  children: 'yes',
  parentingScreener: 'yes',
  parentingDetails: ['child-support', 'decision-making'],
  financialScreener: 'yes',
  financialDetails: ['real-estate', 'retirement-assets'],
  spouseContact: 'direct-contact',
  spouseCooperation: 'no',
  legalAdvice: 'yes'
}

const harness = () => {
  let session: QuizSession
  let host: QuizHost
  const wrapper = mount(defineComponent({
    setup() {
      session = useQuizSession()
      host = useQuizHost(session, {
        hostConfig: {
          hostId: 'referral-quiz',
          mode: 'embedded',
          analytics: { trackingId: 'partner-tracking' },
          bridge: { postMessage: true, targetOrigin: partnerOrigin },
          ctas: { 'solagree-consult': { href: '/book-a-solagree-consult?ref=partner-01', trackingId: 'book-tracking' } }
        },
        onEvent: event => {
          events.push(event)
          log.push(describeHost(event))
        }
      })
      return () => h('div')
    }
  }))
  return { host: host!, session: session!, wrapper }
}

const answerAll = async (host: QuizHost, from = 0, quizAnswers: QuizAnswerMap = answers) => {
  for (const questionId of solagreeQuizQuestionIds.filter(id => quizAnswers[id] !== undefined).slice(from)) {
    const value = quizAnswers[questionId]
    if (Array.isArray(value)) {
      for (const option of value) host.handleMultiAnswer(questionId, { value: option, checked: true })
    } else {
      host.handleSingleAnswer(questionId, value)
    }
    host.handleAdvance()
    await nextTick()
  }
}

beforeEach(() => {
  window.localStorage.clear()
  log.length = 0
  events.length = 0
  trackEvent.mockClear()
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  vi.spyOn(Date.prototype, 'toISOString').mockReturnValue(timestamp)
})
afterEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describeClient('quiz host and Google Analytics event order', () => {
  it('fresh start emits only the first question view', async () => {
    const { wrapper } = harness()
    await nextTick()
    expect(log).toEqual(['host:question_viewed:state'])
    wrapper.unmount()
  })

  it('answering every question emits the full ordered GA and host sequence', async () => {
    const { host, wrapper } = harness()
    await nextTick()
    await answerAll(host)
    expect(log).toEqual([
      'host:question_viewed:state',
      'ga:quiz_started',
      'host:question_answered:state',
      'host:progressed:state->children',
      'host:question_viewed:children',
      'host:question_answered:children',
      'host:progressed:children->financialScreener',
      'host:question_viewed:financialScreener',
      'host:question_answered:financialScreener',
      'host:progressed:financialScreener->spouseContact',
      'host:question_viewed:spouseContact',
      'host:question_answered:spouseContact',
      'host:progressed:spouseContact->legalAdvice',
      'host:question_viewed:legalAdvice',
      'host:question_answered:legalAdvice',
      'host:progressed:legalAdvice->paymentReadiness',
      'host:question_viewed:paymentReadiness',
      'host:question_answered:paymentReadiness',
      'host:progressed:paymentReadiness->result',
      'host:completed:solagree-fit',
      'ga:quiz_completed:solagree-fit'
    ])
    for (const event of events) {
      expect(event).not.toHaveProperty('value')
      expect(event).not.toHaveProperty('tags')
    }
    expect(trackEvent.mock.calls.find(([name]) => name === 'quiz_completed')?.[1]).not.toHaveProperty('tag_ids')
    wrapper.unmount()
  })

  it('restoring mid-quiz stays silent, then continues with live events only', async () => {
    window.localStorage.setItem(solagreeQuizStorageKey, JSON.stringify({
      version: 2, phase: 'question', currentQuestionId: 'spouseContact',
      answers: { state: 'NC', children: 'no', financialScreener: 'no' }
    }))
    const { host, wrapper } = harness()
    await nextTick()
    await nextTick()
    const restored = [...log]
    log.length = 0
    await answerAll(host, 3)
    expect(restored).toEqual([])
    expect(log).toEqual([
      'ga:quiz_started',
      'host:question_answered:spouseContact',
      'host:progressed:spouseContact->legalAdvice',
      'host:question_viewed:legalAdvice',
      'host:question_answered:legalAdvice',
      'host:progressed:legalAdvice->paymentReadiness',
      'host:question_viewed:paymentReadiness',
      'host:question_answered:paymentReadiness',
      'host:progressed:paymentReadiness->result',
      'host:completed:solagree-fit',
      'ga:quiz_completed:solagree-fit'
    ])
    wrapper.unmount()
  })

  it('restoring a result stays silent (no completion), then only the CTA events fire', async () => {
    window.localStorage.setItem(solagreeQuizStorageKey, JSON.stringify({
      version: 2, phase: 'result', currentQuestionId: 'paymentReadiness', answers
    }))
    const { host, wrapper } = harness()
    await nextTick()
    await nextTick()
    const restored = [...log]
    host.handleResultCtaClick(host.resolvedResultView.value!.primaryCta)
    expect(restored).toEqual([])
    expect(log).toEqual(['host:cta_clicked:solagree-fit', 'ga:quiz_cta_clicked:solagree-fit'])
    wrapper.unmount()
  })

  it('reset after a completed attempt emits reset events, a fresh first view and a new start', async () => {
    const { host, wrapper } = harness()
    await nextTick()
    await answerAll(host)
    log.length = 0
    host.handleReset()
    await nextTick()
    const afterReset = [...log]
    log.length = 0
    host.handleSingleAnswer('state', 'NC')
    host.handleAdvance()
    await nextTick()
    expect(afterReset).toEqual(['host:reset', 'ga:quiz_reset', 'host:question_viewed:state'])
    expect(log).toEqual([
      'ga:quiz_started',
      'host:question_answered:state',
      'host:progressed:state->children',
      'host:question_viewed:children'
    ])
    wrapper.unmount()
  })

  it('sends identical complete host, parent bridge and GA streams across different branches', async () => {
    const iframe = document.createElement('iframe')
    document.body.appendChild(iframe)
    const receivingWindow = iframe.contentWindow!
    vi.spyOn(window, 'parent', 'get').mockReturnValue(receivingWindow)
    const postMessage = vi.spyOn(receivingWindow, 'postMessage').mockImplementation(() => {})

    const collect = async (quizAnswers: QuizAnswerMap) => {
      const { host, session, wrapper } = harness()
      await nextTick()
      await answerAll(host, 0, quizAnswers)
      expect(session.phase.value).toBe('result')
      host.handleResultCtaClick(host.resolvedResultView.value!.primaryCta)
      expect(postMessage.mock.calls).toStrictEqual(events.map(event => [{ source: 'solagree.quiz', payload: event }, partnerOrigin]))
      const outbound = { host: [...events], bridge: [...postMessage.mock.calls], ga: [...trackEvent.mock.calls], order: [...log] }
      wrapper.unmount()
      window.localStorage.clear()
      events.length = 0
      log.length = 0
      postMessage.mockClear()
      trackEvent.mockClear()
      return outbound
    }

    try {
      const short = await collect(answers)
      const long = await collect(longerBranch)
      const intermediate = await collect({ ...answers, children: 'yes', parentingScreener: 'no', spouseContact: 'unknown-whereabouts' })
      expect(long).toStrictEqual(short)
      expect(intermediate).toStrictEqual(short)
      const hostContext = {
        hostId: 'referral-quiz', mode: 'embedded', sessionId: 'quiz-i', trackingId: 'partner-tracking', timestamp
      }
      const milestones = ['state', 'children', 'financialScreener', 'spouseContact', 'legalAdvice', 'paymentReadiness']
      expect(short.host).toStrictEqual([
        ...milestones.flatMap((questionId, index) => [
          { ...hostContext, type: 'question_viewed', questionId },
          { ...hostContext, type: 'question_answered', questionId },
          { ...hostContext, type: 'progressed', fromQuestionId: questionId, toQuestionId: milestones[index + 1] ?? 'result' }
        ]),
        { ...hostContext, type: 'completed', outcome: 'solagree-fit', policyId: undefined },
        {
          ...hostContext, type: 'cta_clicked', actionId: 'solagree-consult', outcome: 'solagree-fit', policyId: undefined,
          href: '/book-a-solagree-consult?ref=partner-01', ctaTrackingId: 'book-tracking'
        }
      ])
      const gaContext = {
        host_id: 'referral-quiz', quiz_mode: 'embedded', quiz_session_id: 'quiz-i', tracking_id: 'partner-tracking'
      }
      expect(short.ga).toStrictEqual([
        ['quiz_started', gaContext],
        ['quiz_completed', { ...gaContext, outcome: 'solagree-fit', policy_id: undefined }],
        ['quiz_cta_clicked', {
          ...gaContext, action_id: 'solagree-consult', cta_tracking_id: 'book-tracking', outcome: 'solagree-fit', policy_id: undefined
        }]
      ])
    } finally {
      iframe.remove()
    }
  })

  it.each(['parentingScreener', 'parentingDetails'] as const)('resumes a restored %s at the next public milestone', async (questionId) => {
    const priorAnswers = { state: 'NC', children: 'yes', ...(questionId === 'parentingDetails' ? { parentingScreener: 'yes' } : {}) }
    window.localStorage.setItem(solagreeQuizStorageKey, JSON.stringify({
      version: 2, phase: 'question', currentQuestionId: questionId, answers: priorAnswers
    }))
    const { host, session, wrapper } = harness()
    await nextTick()
    expect(session.currentQuestionId.value).toBe(questionId)
    if (questionId === 'parentingScreener') {
      host.handleSingleAnswer(questionId, 'no')
    } else {
      host.handleMultiAnswer(questionId, { value: 'child-support', checked: true })
    }
    expect(log).toEqual([])
    host.handleAdvance()
    await nextTick()
    expect(log).toEqual(['host:question_viewed:financialScreener'])
    host.handleSingleAnswer('financialScreener', 'no')
    expect(log).toEqual(['host:question_viewed:financialScreener', 'ga:quiz_started', 'host:question_answered:financialScreener'])
    expect(trackEvent.mock.calls[0]?.[1]).not.toHaveProperty('question_id')
    wrapper.unmount()
  })

  it('keeps a round trip through an optional question at one public milestone', async () => {
    const { host, session, wrapper } = harness()
    await nextTick()
    for (const [id, value] of [['state', 'NC'], ['children', 'yes'], ['parentingScreener', 'yes']] as const) {
      host.handleSingleAnswer(id, value)
      host.handleAdvance()
      await nextTick()
    }
    host.handleMultiAnswer('parentingDetails', { value: 'child-support', checked: true })
    host.handleAdvance()
    await nextTick()
    expect(session.currentQuestionId.value).toBe('financialScreener')
    log.length = 0
    host.handleBack()
    await nextTick()
    expect(session.currentQuestionId.value).toBe('parentingDetails')
    host.handleMultiAnswer('parentingDetails', { value: 'decision-making', checked: true })
    host.handleAdvance()
    await nextTick()
    expect(session.currentQuestionId.value).toBe('financialScreener')
    expect(log).toEqual([])
    wrapper.unmount()
  })
})
