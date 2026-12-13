import { defineComponent, h, nextTick, ref } from 'vue'
import * as Vue from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCaseQualifierHost } from '../app/composables/useCaseQualifierHost'
import { useCaseQualifierSession } from '../app/composables/useCaseQualifierSession'
import CaseQualifierAssessmentPanel from '../app/components/case-qualifier/CaseQualifierAssessmentPanel.vue'
import type { CaseQualifierCriterionId, CaseQualifierHostEvent } from '../app/types/case-qualifier'

const describeClient = typeof window !== 'undefined' ? describe : describe.skip
const trackEventMock = vi.fn()

Object.assign(globalThis, {
  ...Vue,
  useGoogleAnalytics: () => ({ trackEvent: trackEventMock }),
  useRuntimeConfig: () => ({
    public: {
      solagreeCaseQualifier: {
        analytics: { enabled: true }
      }
    }
  })
})

beforeEach(() => {
  window.localStorage.clear()
  trackEventMock.mockReset()
})

afterEach(() => {
  window.localStorage.clear()
})

describeClient('case qualifier host lifecycle', () => {
  it('preserves qualifier event names and outcome without exposing the changed criterion or exact score', async () => {
    const events: CaseQualifierHostEvent[] = []
    let host: ReturnType<typeof useCaseQualifierHost> | undefined
    const wrapper = mount(defineComponent({
      setup() {
        const session = useCaseQualifierSession()
        host = useCaseQualifierHost(session, { onEvent: event => events.push(event) })

        return () => h('div')
      }
    }))

    await nextTick()
    host!.handleCriterionChange('simple-estate', true)

    expect(events.map(event => event.type)).toEqual([
      'started',
      'criterion_toggled',
      'completed',
      'outcome_changed'
    ])
    expect(events.find(event => event.type === 'completed')).toMatchObject({
      outcome: 'possible-fit'
    })
    expect(JSON.stringify(events)).not.toMatch(/simple-estate|criterionId|selected|score|progress/)
    expect(JSON.stringify(trackEventMock.mock.calls)).not.toMatch(/simple-estate|criterion_id|selected|criteria_met|progress/)

    host!.handleReset()
    expect(events.at(-1)).toMatchObject({ type: 'reset' })
    wrapper.unmount()
  })

  it.each([
    ['possible-fit', ['cost-limitations']],
    ['good-fit', ['cost-limitations', 'budget-constraints']],
    ['ideal-fit', ['cost-limitations', 'simple-estate', 'court-avoidance', 'resolution-focus', 'litigation-stuck']]
  ] as const)('keeps the %s booking CTA and referral without disclosing any selection', async (outcome, selected) => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('useRoute', () => ({ query: { ref: 'rivera-mediation' } }))
    vi.stubGlobal('useRuntimeConfig', () => ({
      public: { initialConsultQuizEnabled: true, solagreeCaseQualifier: { analytics: { enabled: true } } }
    }))
    const events: CaseQualifierHostEvent[] = []
    let choose: (id: CaseQualifierCriterionId, selected: boolean) => void = () => {}
    const wrapper = mount(defineComponent({
      setup() {
        const session = useCaseQualifierSession()
        const host = useCaseQualifierHost(session, { onEvent: event => events.push(event) })
        choose = host.handleCriterionChange
        return () => h(CaseQualifierAssessmentPanel, {
          score: session.score.value,
          result: host.resolvedResultView.value,
          headingLevel: 1,
          onCta: host.handleResultCtaClick
        })
      }
    }))
    try {
      for (const id of selected) choose(id, true)
      await nextTick()
      const link = wrapper.get<HTMLAnchorElement>('.case-qualifier-assessment__cta--primary')
      expect(link.attributes('href')).toBe('/book-a-solagree-consult?ref=rivera-mediation')
      let intercepted = false
      link.element.addEventListener('click', event => {
        intercepted = event.defaultPrevented
        event.preventDefault()
      })
      await link.trigger('click')
      expect(intercepted).toBe(false)
      expect(events.at(-1)).toMatchObject({ type: 'cta_clicked', outcome })
      expect(trackEventMock).toHaveBeenCalledWith('case_qualifier_cta_clicked', expect.objectContaining({ outcome }))
      const outbound = JSON.stringify([events, trackEventMock.mock.calls])
      for (const id of selected) expect(outbound).not.toContain(id)
      expect(outbound).not.toMatch(/criterionId|criterion_id|selected|score|criteria_met|progress|quizAnswers/)
      expect(fetch).not.toHaveBeenCalled()
    } finally {
      wrapper.unmount()
      vi.unstubAllGlobals()
    }
  })

  it('restores qualifier state without acquiring quiz-style restore completion events', async () => {
    const restoredSession = {
      selectedCriterionIds: ref([
        'simple-estate',
        'budget-constraints',
        'financial-transparency'
      ]),
      hasRestoredPersistedState: ref(true),
      score: ref(3),
      outcome: ref('possible-fit'),
      progressValue: ref(25),
      resultView: ref(null),
      setCriterionSelected: vi.fn(),
      reset: vi.fn()
    } as unknown as ReturnType<typeof useCaseQualifierSession>

    const events: CaseQualifierHostEvent[] = []
    const wrapper = mount(defineComponent({
      setup() {
        useCaseQualifierHost(restoredSession, { onEvent: event => events.push(event) })

        return () => h('div')
      }
    }))

    await nextTick()
    await nextTick()

    expect(events).toEqual([])
    expect(trackEventMock).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
