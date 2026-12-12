import { defineComponent, h, nextTick, ref } from 'vue'
import * as Vue from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCaseQualifierHost } from '../app/composables/useCaseQualifierHost'
import { useCaseQualifierSession } from '../app/composables/useCaseQualifierSession'
import { useQuizHost } from '../app/composables/useQuizHost'
import { useQuizSession } from '../app/composables/useQuizSession'
import { solagreeQuizStorageKey } from '../app/data/quiz'
import type { CaseQualifierHostConfigInput } from '../app/types/case-qualifier'
import type { QuizHostConfigInput } from '../app/types/quiz'

const calls: unknown[][] = []
const record = (channel: string) => (...args: unknown[]) => calls.push([channel, ...args])
const captureAttempt = vi.hoisted(() => vi.fn())
vi.mock('~/composables/useDailyAnalyticsAttempt', () => ({
  useDailyAnalyticsAttempt: captureAttempt
}))

Object.assign(globalThis, {
  ...Vue,
  useGoogleAnalytics: () => ({ trackEvent: record('ga') }),
  useRuntimeConfig: () => ({
    public: {
      solagreeQuiz: { hostId: 'quiz-runtime' },
      solagreeCaseQualifier: {
        hostId: 'qualifier-runtime',
        mode: 'embedded',
        analytics: { trackingId: 'qualifier-tracking' }
      }
    }
  })
})

const timestamp = '2026-01-02T03:04:05.000Z'

beforeEach(() => {
  window.localStorage.clear()
  calls.length = 0
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  vi.spyOn(Date.prototype, 'toISOString').mockReturnValue(timestamp)
  captureAttempt.mockReset()
  captureAttempt.mockImplementation(() => ({
    restore: record('restore'),
    mutate: record('mutate'),
    result: record('result'),
    cta: record('cta'),
    reset: record('reset')
  }))
})

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.clear()
})

describe('host runtime contracts through the public host composables', () => {
  it('passes quiz restore and completion flags and keeps CTA payloads reactive', async () => {
    window.localStorage.setItem(solagreeQuizStorageKey, JSON.stringify({
      version: 2,
      phase: 'result',
      currentQuestionId: 'paymentReadiness',
      hasCompletedAttempt: true,
      answers: {
        state: 'NC',
        children: 'no',
        financialScreener: 'no',
        spouseContact: 'cannot-find',
        legalAdvice: 'no',
        paymentReadiness: 'ready-now'
      }
    }))
    const config = ref<QuizHostConfigInput>()
    let host: ReturnType<typeof useQuizHost>
    const wrapper = mount(defineComponent({
      setup() {
        host = useQuizHost(useQuizSession(), {
          hostConfig: config,
          onEvent: record('host')
        })
        return () => h('div')
      }
    }))

    await nextTick()
    expect(calls).toStrictEqual([['restore', true, true]])
    expect(host!.hostConfig.value.hostId).toBe('quiz-runtime')
    expect(captureAttempt).toHaveBeenCalledExactlyOnceWith('quiz', expect.any(Function))
    const isCaptureEnabled = captureAttempt.mock.calls[0]![1] as () => boolean
    expect(isCaptureEnabled()).toBe(true)

    config.value = {
      hostId: 'quiz-override',
      mode: 'embedded',
      analytics: { trackingId: 'quiz-tracking' },
      ctas: { 'solagree-consult': { href: '/partner-booking', trackingId: 'cta-tracking' } }
    }
    calls.length = 0
    host!.handleResultCtaClick(host!.resolvedResultView.value!.primaryCta)
    const hostCta = {
      type: 'cta_clicked',
      actionId: 'solagree-consult',
      href: '/partner-booking',
      ctaTrackingId: 'cta-tracking',
      outcome: 'solagree-fit',
      policyId: undefined,
      hostId: 'quiz-override',
      mode: 'embedded',
      sessionId: 'quiz-i',
      trackingId: 'quiz-tracking',
      timestamp
    }
    expect(calls).toStrictEqual([
      ['cta', 'solagree-fit'],
      ['host', hostCta],
      ['ga', 'quiz_cta_clicked', {
        action_id: 'solagree-consult',
        cta_tracking_id: 'cta-tracking',
        outcome: 'solagree-fit',
        policy_id: undefined,
        host_id: 'quiz-override',
        quiz_mode: 'embedded',
        quiz_session_id: 'quiz-i',
        tracking_id: 'quiz-tracking'
      }]
    ])

    config.value.analytics!.enabled = false
    expect(isCaptureEnabled()).toBe(false)
    calls.length = 0
    host!.handleResultCtaClick(host!.resolvedResultView.value!.primaryCta)
    expect(calls).toStrictEqual([['cta', 'solagree-fit'], ['host', hostCta]])
    wrapper.unmount()
  })

  it('passes only the qualifier restore selection flag and preserves interleaved payloads', () => {
    const config = ref<CaseQualifierHostConfigInput>()
    let host: ReturnType<typeof useCaseQualifierHost>
    const wrapper = mount(defineComponent({
      setup() {
        const session = useCaseQualifierSession()
        session.setCriterionSelected('simple-estate', true)
        host = useCaseQualifierHost(session, {
          hostConfig: () => config.value,
          onEvent: record('host')
        })
        return () => h('div')
      }
    }))

    expect(captureAttempt).toHaveBeenCalledExactlyOnceWith('qualifier', expect.any(Function))
    expect(calls).toStrictEqual([['restore', true]])
    expect(host!.hostConfig.value.hostId).toBe('qualifier-runtime')
    host!.handleReset()
    expect(host!.resolvedResultView.value).toBeNull()
    calls.length = 0

    config.value = { ctas: { 'solagree-consult': { href: '/qualifier-booking', trackingId: 'cta-tracking' } } }
    host!.handleCriterionChange('simple-estate', true)
    expect(host!.resolvedResultView.value!.primaryCta.href).toBe('/qualifier-booking')
    host!.handleResultCtaClick(host!.resolvedResultView.value!.primaryCta)
    host!.handleReset()

    const hostContext = {
      hostId: 'qualifier-runtime',
      mode: 'embedded',
      sessionId: 'case-qualifier-i',
      trackingId: 'qualifier-tracking',
      timestamp
    }
    const gaContext = {
      host_id: 'qualifier-runtime',
      case_qualifier_mode: 'embedded',
      case_qualifier_session_id: 'case-qualifier-i',
      tracking_id: 'qualifier-tracking'
    }
    expect(calls).toStrictEqual([
      ['mutate'],
      ['result', 'possible-fit'],
      ['host', { type: 'started', ...hostContext }],
      ['ga', 'case_qualifier_started', gaContext],
      ['host', {
        type: 'criterion_toggled', criterionId: 'simple-estate', selected: true, score: 1, progress: 8, ...hostContext
      }],
      ['ga', 'case_qualifier_criterion_toggled', {
        criterion_id: 'simple-estate', selected: true, criteria_met: 1, progress: 8, ...gaContext
      }],
      ['host', { type: 'completed', outcome: 'possible-fit', score: 1, progress: 8, ...hostContext }],
      ['ga', 'case_qualifier_completed', { outcome: 'possible-fit', criteria_met: 1, progress: 8, ...gaContext }],
      ['host', { type: 'outcome_changed', outcome: 'possible-fit', score: 1, ...hostContext }],
      ['ga', 'case_qualifier_outcome_changed', { outcome: 'possible-fit', criteria_met: 1, ...gaContext }],
      ['cta', 'possible-fit'],
      ['host', {
        type: 'cta_clicked', actionId: 'solagree-consult', ctaTrackingId: 'cta-tracking', outcome: 'possible-fit', score: 1, ...hostContext
      }],
      ['ga', 'case_qualifier_cta_clicked', {
        action_id: 'solagree-consult', cta_tracking_id: 'cta-tracking', outcome: 'possible-fit', criteria_met: 1, ...gaContext
      }],
      ['reset'],
      ['host', { type: 'reset', ...hostContext }],
      ['ga', 'case_qualifier_reset', gaContext]
    ])
    wrapper.unmount()
  })
})
