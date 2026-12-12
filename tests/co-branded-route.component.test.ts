import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  Suspense,
  computed,
  defineComponent,
  h,
  nextTick,
  onErrorCaptured,
  reactive,
  watch
} from 'vue'
import type { Component, ComputedRef } from 'vue'
import CoBrandedPageRouteShell from '../app/components/co-branded/CoBrandedPageRouteShell.vue'
import { useSolagreeSeo } from '../app/composables/useSolagreeSeo'
import CdfaGoEmbedPage from '../app/pages/cdfa/go/[slug]/embed.vue'
import CdfaGoPage from '../app/pages/cdfa/go/[slug]/index.vue'
import GoEmbedPage from '../app/pages/go/[slug]/embed.vue'
import GoPage from '../app/pages/go/[slug]/index.vue'
import { fetchCoBrandedPageConfig } from '../app/services/co-branded-page-api'
import { PortalApiConfigurationError } from '../app/services/portal-api'
import type { CoBrandedPagePublicConfig } from '../shared/types/co-branded-page'
import { createUseAsyncDataHarness } from './helpers/use-async-data-harness'

vi.mock('~/services/co-branded-page-api', () => ({
  fetchCoBrandedPageConfig: vi.fn()
}))

vi.mock('~/components/co-branded/CoBrandedPageRenderer.vue', async () => {
  const { defineComponent: defineStubComponent } = await import('vue')

  return {
    default: defineStubComponent({
      name: 'CoBrandedPageRenderer',
      props: {
        config: { type: Object, required: true },
        mode: { type: String, required: true },
        openConsultOnLoad: { type: Boolean, default: false }
      },
      setup(props: { config: CoBrandedPagePublicConfig, mode: string, openConsultOnLoad: boolean }) {
        return () => h(
          'div',
          {
            class: 'co-branded-page-renderer-stub',
            'data-mode': props.mode,
            'data-consult-open': String(props.openConsultOnLoad),
            'data-company-name': props.config.companyName
          },
          props.config.companyName
        )
      }
    })
  }
})

const fetchConfigMock = vi.mocked(fetchCoBrandedPageConfig)

const routeState = reactive({ slug: 'rivera-mediation' })
const routeQuery = reactive({ consult: '' })
const showErrorCalls: unknown[] = []
const seoMetaCalls: Array<Record<string, unknown>> = []
const headEntries: Array<() => { link?: Array<{ rel?: string, href?: string }> }> = []

const { records: asyncDataRecords, useAsyncData } = createUseAsyncDataHarness()
const useAsyncDataMock = vi.fn(useAsyncData)

const createErrorStub = (input: { fatal?: boolean, statusCode?: number, statusMessage?: string }): Error & { fatal?: boolean, statusCode?: number } => {
  return Object.assign(new Error(input.statusMessage ?? ''), input)
}

const createDeferred = <T>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((promiseResolve) => {
    resolve = promiseResolve
  })

  return { promise, resolve }
}

Object.assign(globalThis, {
  computed,
  createError: createErrorStub,
  showError: (error: unknown) => {
    showErrorCalls.push(error)
  },
  useAsyncData: useAsyncDataMock,
  useHead: (entry: () => { link?: Array<{ rel?: string, href?: string }> }) => {
    headEntries.push(entry)
  },
  useRoute: () => ({ params: routeState, query: routeQuery }),
  useRuntimeConfig: () => ({
    public: {
      portalApiBaseUrl: 'https://portal.solagree.test',
      siteUrl: 'https://www.solagree.com'
    }
  }),
  useSeoMeta: (input: Record<string, unknown>) => {
    seoMetaCalls.push(input)
  },
  useSolagreeSeo,
  watch
})

enableAutoUnmount(afterEach)

const mountRoute = (page: Component) => {
  const routeErrors: unknown[] = []
  const RouteHost = defineComponent({
    name: 'CoBrandedRouteHost',
    setup() {
      onErrorCaptured((error: unknown) => {
        routeErrors.push(error)

        return false
      })

      return () => h(Suspense, null, { default: () => h(page) })
    }
  })

  const wrapper = mount(RouteHost, {
    global: {
      components: {
        CoBrandedPageRouteShell
      },
      config: {
        errorHandler: (error: unknown) => {
          routeErrors.push(error)
        }
      }
    }
  })

  return { routeErrors, wrapper }
}

const settleAsyncData = async () => {
  await flushPromises()
  await nextTick()
}

const createPortalConfig = (pageType: 'standard' | 'cdfa' = 'standard'): CoBrandedPagePublicConfig => ({
  pageType,
  slug: routeState.slug,
  templateId: pageType === 'cdfa' ? 'cdfa-basic-v1' : 'solagree-basic-v1',
  companyName: 'Rivera Mediation',
  attorneyName: 'Jamie Rivera',
  firmName: 'Rivera Mediation LLC',
  phoneNumber: '415-555-1234',
  emailAddress: 'jamie@rivera.test',
  logoUrl: 'https://portal.solagree.test/uploads/rivera-logo.png',
  ctaUrl: '/book-an-attorney-consult?ref=rivera-mediation'
})

const portalError = (statusCode: number, statusMessage: string) => {
  return Object.assign(new Error(`[GET] "https://portal.solagree.test/...": ${statusCode} ${statusMessage}`), {
    statusCode,
    statusMessage
  })
}

const routeVariants = [
  {
    label: 'standard page',
    page: GoPage,
    mode: 'page',
    pageType: 'standard' as const,
    seoPath: '/go/rivera-mediation'
  },
  {
    label: 'standard embed',
    page: GoEmbedPage,
    mode: 'embed',
    pageType: 'standard' as const,
    seoPath: '/go/rivera-mediation/embed'
  },
  {
    label: 'cdfa page',
    page: CdfaGoPage,
    mode: 'page',
    pageType: 'cdfa' as const,
    seoPath: '/cdfa/go/rivera-mediation'
  },
  {
    label: 'cdfa embed',
    page: CdfaGoEmbedPage,
    mode: 'embed',
    pageType: 'cdfa' as const,
    seoPath: '/cdfa/go/rivera-mediation/embed'
  }
]

beforeEach(() => {
  routeState.slug = 'rivera-mediation'
  routeQuery.consult = ''
  asyncDataRecords.clear()
  useAsyncDataMock.mockClear()
  showErrorCalls.length = 0
  seoMetaCalls.length = 0
  headEntries.length = 0
  fetchConfigMock.mockReset()
})

describe('Co-branded route runtime', () => {
  it.each(routeVariants)('opens the selected request form on direct CTA entry ($label)', async ({ page, pageType }) => {
    routeQuery.consult = '1'
    fetchConfigMock.mockImplementation(async () => createPortalConfig(pageType))
    const { routeErrors, wrapper } = mountRoute(page)
    await settleAsyncData()
    expect(routeErrors).toHaveLength(0)
    expect(wrapper.get('.co-branded-page-renderer-stub').attributes('data-consult-open')).toBe('true')
  })

  it.each(routeVariants)('renders the partner page after the client configuration loads ($label)', async ({ page, mode, pageType }) => {
    fetchConfigMock.mockImplementation(async () => createPortalConfig(pageType))

    const { routeErrors, wrapper } = mountRoute(page)

    await settleAsyncData()

    expect(routeErrors).toHaveLength(0)
    expect(fetchConfigMock).toHaveBeenCalledWith({
      portalApiBaseUrl: 'https://portal.solagree.test',
      slug: 'rivera-mediation',
      pageType
    })

    const renderer = wrapper.get('.co-branded-page-renderer-stub')

    expect([...asyncDataRecords.keys()]).toEqual([`co-branded-page:${pageType}:${mode}:rivera-mediation`])
    expect(useAsyncDataMock.mock.calls[0]?.[2]?.server).toBe(false)
    expect(renderer.attributes('data-mode')).toBe(mode)
    expect(renderer.attributes('data-company-name')).toBe('Rivera Mediation')
  })

  it.each(routeVariants)('keeps every route variant noindex with the route-specific canonical path ($label)', async ({ page, seoPath }) => {
    fetchConfigMock.mockImplementation(async () => createPortalConfig())

    mountRoute(page)

    await settleAsyncData()

    const seoInput = seoMetaCalls[0] as { robots: ComputedRef<string> } | undefined
    const canonicalLink = headEntries[0]?.().link?.find(link => link.rel === 'canonical')

    expect(seoInput?.robots.value).toBe('noindex, nofollow')
    expect(canonicalLink?.href).toBe(`https://www.solagree.com${seoPath}`)
  })

  it.each(routeVariants)('surfaces a fatal 404 when the portal confirms the slug is missing ($label)', async ({ page }) => {
    fetchConfigMock.mockImplementation(async () => null)

    const { routeErrors, wrapper } = mountRoute(page)

    await settleAsyncData()

    expect(routeErrors).toHaveLength(1)
    expect(routeErrors[0]).toMatchObject({ statusCode: 404, fatal: true })
    expect(routeErrors[0]).not.toHaveProperty('statusMessage')
    expect(showErrorCalls).toHaveLength(0)
    expect(wrapper.find('.co-branded-page-renderer-stub').exists()).toBe(false)
  })

  const failureCases: Array<{
    label: string
    lookupFailure: () => Promise<never>
    expectedStatusCode: number
  }> = [
    {
      label: 'a portal 5xx preserves the upstream status instead of a 404',
      lookupFailure: async () => {
        throw portalError(503, 'Service Unavailable')
      },
      expectedStatusCode: 503
    },
    {
      label: 'a network or timeout failure surfaces a 502 instead of a 404',
      lookupFailure: async () => {
        throw new TypeError('fetch failed')
      },
      expectedStatusCode: 502
    },
    {
      label: 'a missing portal configuration surfaces a 500 instead of a 404',
      lookupFailure: async () => {
        throw new PortalApiConfigurationError()
      },
      expectedStatusCode: 500
    }
  ]

  it.each(failureCases)('direct entry where $label', async ({ lookupFailure, expectedStatusCode }) => {
    fetchConfigMock.mockImplementation(lookupFailure)

    const { routeErrors, wrapper } = mountRoute(GoPage)

    await settleAsyncData()

    expect(routeErrors).toHaveLength(1)
    expect(routeErrors[0]).toMatchObject({ statusCode: expectedStatusCode, fatal: true })
    expect(routeErrors[0]).not.toMatchObject({ statusCode: 404 })
    expect(routeErrors[0]).toHaveProperty('statusMessage', 'We could not load this Solagree partner page right now. Please try again.')
    expect(showErrorCalls).toHaveLength(0)
    expect(wrapper.find('.co-branded-page-renderer-stub').exists()).toBe(false)
  })

  it('parameter navigation to a missing slug raises the fatal 404 through showError', async () => {
    fetchConfigMock.mockImplementation(async () => createPortalConfig())

    const { wrapper } = mountRoute(GoPage)

    await settleAsyncData()

    expect(wrapper.find('.co-branded-page-renderer-stub').exists()).toBe(true)

    fetchConfigMock.mockImplementation(async () => null)
    routeState.slug = 'missing-partner'

    await settleAsyncData()

    expect(showErrorCalls).toHaveLength(1)
    expect(showErrorCalls[0]).toMatchObject({ statusCode: 404, fatal: true })
    expect(showErrorCalls[0]).not.toHaveProperty('statusMessage')
  })

  it('does not render the previous partner configuration while a new slug is loading', async () => {
    const betaConfig = createDeferred<CoBrandedPagePublicConfig>()

    fetchConfigMock.mockImplementation(async (slug: { slug: string }) => {
      return slug.slug === 'beta-partner' ? betaConfig.promise : createPortalConfig()
    })

    const { wrapper } = mountRoute(GoPage)

    await settleAsyncData()

    expect(wrapper.find('.co-branded-page-renderer-stub').exists()).toBe(true)

    routeState.slug = 'beta-partner'

    await nextTick()

    expect(wrapper.find('.co-branded-page-renderer-stub').exists()).toBe(false)
    expect(wrapper.get('[role="status"]').attributes('aria-label')).toBe('Loading co-branded page')

    betaConfig.resolve(createPortalConfig())

    await settleAsyncData()

    expect(wrapper.get('.co-branded-page-renderer-stub').attributes('data-company-name')).toBe('Rivera Mediation')
  })

  it('parameter navigation to an upstream failure raises the preserved status through showError', async () => {
    fetchConfigMock.mockImplementation(async () => createPortalConfig())

    mountRoute(GoPage)

    await settleAsyncData()

    fetchConfigMock.mockImplementation(async () => {
      throw portalError(500, 'Internal Server Error')
    })
    routeState.slug = 'failing-partner'

    await settleAsyncData()

    expect(showErrorCalls).toHaveLength(1)
    expect(showErrorCalls[0]).toMatchObject({ statusCode: 500, fatal: true })
    expect(showErrorCalls[0]).toHaveProperty('statusMessage', 'We could not load this Solagree partner page right now. Please try again.')
  })
})
