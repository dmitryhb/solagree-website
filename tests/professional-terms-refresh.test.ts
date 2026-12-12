import { describe, expect, it, vi } from 'vitest'
import { defineComponent, onMounted } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { useProfessionalTerms } from '../app/composables/useProfessionalTerms'
import { refreshTermsAfterVersionConflict } from '../app/utils/professional-terms'

describe('terms refresh after an application version conflict', () => {
  it('refreshes the displayed document and requires a fresh checkbox acknowledgment', async () => {
    const steps: string[] = []
    await refreshTermsAfterVersionConflict(
      { statusCode: 409 },
      async () => { steps.push('refresh') },
      () => { steps.push('clear') }
    )
    expect(steps).toEqual(['refresh', 'clear'])
  })

  it('keeps terms state for unrelated failures', async () => {
    const refresh = vi.fn(async () => {})
    const clear = vi.fn()
    await refreshTermsAfterVersionConflict({ statusCode: 500 }, refresh, clear)
    expect(refresh).not.toHaveBeenCalled()
    expect(clear).not.toHaveBeenCalled()
  })

  it('loads the approved terms through the portal GET transport and clears stale terms on failure', async () => {
    const response = { available: true, current: { version: 'v1', url: '/terms.pdf' } }
    const fetcher = vi.fn().mockResolvedValueOnce(response).mockRejectedValueOnce(new Error('offline'))
    let terms!: ReturnType<typeof useProfessionalTerms>
    vi.stubGlobal('onMounted', onMounted)
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { portalApiBaseUrl: 'https://portal.example.test/' } }))
    vi.stubGlobal('$fetch', fetcher)
    const wrapper = mount(defineComponent({
      setup() {
        terms = useProfessionalTerms()
        return () => null
      }
    }))

    try {
      await flushPromises()
      expect(fetcher.mock.calls).toEqual([[
        'https://portal.example.test/api/public/professional-terms',
        { signal: expect.any(AbortSignal), retry: 0 }
      ]])
      expect(terms.terms.value).toEqual(response)

      await terms.refresh()
      expect(fetcher).toHaveBeenCalledTimes(2)
      expect(terms.terms.value).toEqual({ available: false, current: null })
    } finally {
      wrapper.unmount()
      vi.unstubAllGlobals()
    }
  })
})
