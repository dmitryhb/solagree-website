import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref, Suspense } from 'vue'
import { createMemoryHistory, createRouter, type RouteLocationRaw } from 'vue-router'
import LegacyConsultPage from '../app/pages/c/[slug]/index.vue'
import LegacyConsultThankYouPage from '../app/pages/c/[slug]/thank-you.vue'

enableAutoUnmount(afterEach)
afterEach(() => vi.unstubAllGlobals())

const aliases = [
  ['/c/:slug', '/meet/:slug', LegacyConsultPage],
  ['/c/:slug/thank-you', '/meet/:slug/thank-you', LegacyConsultThankYouPage]
] as const

describe.each(aliases)('%s redirects to %s', (source, target, page) => {
  const search = '?ref=one%26two&name=two%20words&ref=three&returnTo=%2Fwelcome&empty=&flag&from=redirect%23hash'

  const mountAlias = async (sourceUrl: string, server: boolean) => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: source, component: page },
        { path: target, component: { render: () => null } }
      ]
    })
    const url = new URL(sourceUrl, 'http://localhost')
    const route = router.resolve(server ? `${url.pathname}${url.search}` : sourceUrl)
    const request = server ? { node: { req: { url: sourceUrl } } } : undefined
    const location = ref<string>()
    const status = ref<number>()
    const navigateTo = vi.fn(async (to: RouteLocationRaw, options: { redirectCode: number }) => {
      if (!server) return router.push(to)
      const { pathname, search, hash } = new URL(router.resolve(to).fullPath, 'http://localhost')
      location.value = `${pathname}${search}${hash}`
      status.value = options.redirectCode
    })
    vi.stubGlobal('navigateTo', navigateTo)
    vi.stubGlobal('setResponseStatus', (_event: unknown, code: number) => { status.value = code })
    vi.stubGlobal('useRequestEvent', () => request)
    vi.stubGlobal('useResponseHeader', () => location)
    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useRouter', () => router)

    mount(defineComponent({ render: () => h(Suspense, null, { default: () => h(page) }) }))
    await flushPromises()

    if (!server) expect(navigateTo).not.toHaveBeenCalled()
    return { location: location.value, status: status.value, clientPath: router.currentRoute.value.fullPath }
  }

  it.each([
    ['basic-slug', 'basic-slug', ''],
    ['%20north%2Fsouth%3F%20', 'north%2Fsouth%3F', search],
    ['week%23one', 'week%23one', "?source=guest's"],
    ['basic-slug', 'basic-slug', '?']
  ])('returns 301 with the exact request query for %s', async (sourceSlug, targetSlug, query) => {
    const result = await mountAlias(`${source.replace(':slug', sourceSlug)}${query}`, true)
    expect(result.status).toBe(301)
    expect(result.location).toBe(`${target.replace(':slug', targetSlug)}${query}`)
  })

  it.each([
    ['week%23one', 'week%23one', ''],
    ['%20north%252Fsouth%2B%20', 'north%252Fsouth%2B', search]
  ])('preserves encoded paths and query bytes in the browser for %s', async (sourceSlug, targetSlug, query) => {
    const result = await mountAlias(`${source.replace(':slug', sourceSlug)}${query}#fragment?ignored`, false)
    expect(result.clientPath).toBe(`${target.replace(':slug', targetSlug)}${query}`)
  })
})
