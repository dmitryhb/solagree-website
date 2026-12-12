import { afterEach, expect, it, vi } from 'vitest'

const marketingOrigin = await vi.importActual<typeof import('../app/services/marketing-origin')>('../app/services/marketing-origin')

vi.mock('../app/services/marketing-origin', () => ({
  ...marketingOrigin,
  installMarketingOriginRuntime: vi.fn(),
  parseBrowserMarketingCapture: () => null
}))

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

it.each([
  '/go/partner-a', '/go/partner-a/embed',
  '/cdfa/go/partner-a', '/cdfa/go/partner-a/embed',
  '/co-branded/partner-a'
])('preserves partner entry %s when navigation outruns an earlier capture request', async (partnerPath) => {
  let release!: () => void
  const initialRequest = new Promise<void>(resolve => { release = resolve })
  let onNavigation!: (_to: unknown, _from: unknown, failure?: unknown) => void
  const router = {
    currentRoute: { value: { path: '/', query: {} } },
    afterEach: (callback: typeof onNavigation) => { onNavigation = callback }
  }
  const observed: Array<{ referralCode: string | null, entrySurface: string }> = []
  vi.stubGlobal('defineNuxtPlugin', (plugin: () => void) => plugin)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { portalApiBaseUrl: 'http://portal.example.test' } }))
  vi.stubGlobal('useRouter', () => router)
  vi.stubGlobal('useState', () => ({ value: null }))
  vi.stubGlobal('$fetch', async (_url: string, options: { body: typeof observed[number] }) => {
    observed.push({ referralCode: options.body.referralCode, entrySurface: options.body.entrySurface })
    if (observed.length === 1) await initialRequest
    return {
      context: { journeyId: 'c83d057c-1d48-4f59-9129-207df871fbdf', proof: 'a'.repeat(64) },
      expiresAt: '2027-01-01T00:00:00Z'
    }
  })
  const { default: plugin } = await import('../app/plugins/marketing-origin.client')
  plugin()
  await vi.waitFor(() => { expect(observed).toHaveLength(1) })
  router.currentRoute.value = { path: partnerPath, query: {} }
  onNavigation(null, null)
  router.currentRoute.value = { path: '/book-a-solagree-consult', query: {} }
  onNavigation(null, null)
  release()
  await vi.waitFor(() => { expect(observed).toHaveLength(3) })
  expect(observed).toEqual([
    { referralCode: null, entrySurface: 'website' },
    { referralCode: 'partner-a', entrySurface: 'co_branded' },
    { referralCode: null, entrySurface: 'booking' }
  ])
  expect(JSON.parse(localStorage.getItem('solagree-marketing-origin-v1') ?? 'null')).toMatchObject({
    context: { journeyId: 'c83d057c-1d48-4f59-9129-207df871fbdf' }
  })
})

it('continues queued route captures with the last successful context after a failed POST', async () => {
  const response = {
    context: { journeyId: 'c83d057c-1d48-4f59-9129-207df871fbdf', proof: 'a'.repeat(64) },
    expiresAt: '2027-01-01T00:00:00Z'
  }
  let rejectCapture!: (reason: Error) => void
  const failedCapture = new Promise<never>((_resolve, reject) => { rejectCapture = reject })
  const fetcher = vi.fn()
    .mockResolvedValueOnce(response)
    .mockReturnValueOnce(failedCapture)
    .mockResolvedValueOnce(response)
  let onNavigation!: (_to: unknown, _from: unknown, failure?: unknown) => void
  const router = {
    currentRoute: { value: { path: '/', query: {} } },
    afterEach: (callback: typeof onNavigation) => { onNavigation = callback }
  }
  vi.stubGlobal('defineNuxtPlugin', (plugin: () => void) => plugin)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { portalApiBaseUrl: 'https://portal.example.test/' } }))
  vi.stubGlobal('useRouter', () => router)
  vi.stubGlobal('useState', () => ({ value: null }))
  vi.stubGlobal('$fetch', fetcher)

  const { default: plugin } = await import('../app/plugins/marketing-origin.client')
  plugin()
  await vi.waitFor(() => {
    expect(JSON.parse(localStorage.getItem('solagree-marketing-origin-v1') ?? 'null')).toEqual(response)
  })

  router.currentRoute.value = { path: '/go/partner-a', query: {} }
  onNavigation(null, null)
  router.currentRoute.value = { path: '/book-a-solagree-consult', query: { ref: 'booking-ref' } }
  onNavigation(null, null)
  await vi.waitFor(() => { expect(fetcher).toHaveBeenCalledTimes(2) })
  rejectCapture(new Error('offline'))
  await vi.waitFor(() => { expect(fetcher).toHaveBeenCalledTimes(3) })

  const endpoint = 'https://portal.example.test/api/marketing-origin/capture'
  expect(fetcher.mock.calls).toEqual([
    [endpoint, { method: 'POST', body: { context: null, referralCode: null, entrySurface: 'website' } }],
    [endpoint, { method: 'POST', body: { context: response.context, referralCode: 'partner-a', entrySurface: 'co_branded' } }],
    [endpoint, { method: 'POST', body: { context: response.context, referralCode: 'booking-ref', entrySurface: 'booking' } }]
  ])
})
