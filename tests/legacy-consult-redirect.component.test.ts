import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createApp, setResponseHeader, setResponseStatus, toNodeListener } from 'h3'
import { callNodeRequestHandler } from 'node-mock-http'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, Suspense } from 'vue'
import { createMemoryHistory, createRouter, type RouteLocationRaw } from 'vue-router'
import LegacyConsultPage from '../app/pages/c/[slug]/index.vue'
import LegacyConsultThankYouPage from '../app/pages/c/[slug]/thank-you.vue'
// Test the same request URL the Nuxt SSR renderer gives Vue Router.
import { toRequestEvent } from '../node_modules/@nuxt/nitro-server/dist/runtime/utils/event.mjs'

enableAutoUnmount(afterEach)
afterEach(() => vi.unstubAllGlobals())

const aliases = [
  ['/c/:slug', '/meet/:slug', LegacyConsultPage],
  ['/c/:slug/thank-you', '/meet/:slug/thank-you', LegacyConsultThankYouPage]
] as const

const mountAlias = async (sourceUrl: string, server: boolean) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: aliases.flatMap(([source, target, page]) => [
      { path: source, component: page },
      { path: target, component: { render: () => null } }
    ])
  })
  const renderAlias = async (route: ReturnType<typeof router.resolve>) => {
    const alias = aliases.find(([path]) => path === route.matched[0]?.path)
    if (!alias) throw new Error(`No alias component matched ${route.fullPath}`)

    vi.stubGlobal('useRoute', () => route)
    vi.stubGlobal('useRouter', () => router)
    mount(defineComponent({ render: () => h(Suspense, null, { default: () => h(alias[2]) }) }))
    await flushPromises()
  }

  if (!server) {
    vi.stubGlobal('useRequestEvent', () => undefined)
    const navigateTo = vi.fn((to: RouteLocationRaw) => router.push(to))
    vi.stubGlobal('navigateTo', navigateTo)
    await renderAlias(router.resolve(sourceUrl))
    expect(navigateTo).not.toHaveBeenCalled()
    return { clientPath: router.currentRoute.value.fullPath }
  }

  const app = createApp()
  app.use(async (event) => {
    const { url } = toRequestEvent(event)
    vi.stubGlobal('useRequestEvent', () => event)
    vi.stubGlobal('useResponseHeader', (header: string) => ({
      set value(value: string) { setResponseHeader(event, header, value) }
    }))
    vi.stubGlobal('setResponseStatus', setResponseStatus)
    vi.stubGlobal('navigateTo', async (to: RouteLocationRaw, options: { redirectCode: number }) => {
      const { pathname, search, hash } = new URL(router.resolve(to).fullPath, 'http://localhost')
      setResponseHeader(event, 'Location', `${pathname}${search}${hash}`)
      setResponseStatus(event, options.redirectCode)
    })
    await renderAlias(router.resolve(url.pathname + url.search))
    return 'Redirecting'
  })
  const response = await callNodeRequestHandler(toNodeListener(app), { url: sourceUrl })
  return { location: response.headers.location, status: response.status }
}

describe.each(aliases)('%s redirects to %s', (source, target) => {
  const search = '?ref=one%26two&name=two%20words&ref=three&returnTo=%2Fwelcome&empty=&flag&from=redirect%23hash'

  it.each([
    ['basic-slug', 'basic-slug', ''],
    ['thank-you', 'thank-you', ''],
    ['week%3Fone', 'week%3Fone', ''],
    ['week%3Fone', 'week%3Fone', '?ref=a%26b'],
    ['%20north%2Fsouth%3F%20', 'north%2Fsouth%3F', search],
    ['week%23one', 'week%23one', "?source=guest's"],
    ['season%23two%253F', 'season%23two%253F', "?source=guest's"],
    ['%2F%2Fother.example', '%2F%2Fother.example', '?next=//other.example'],
    ['basic-slug', 'basic-slug', '?']
  ])('returns 301 from slug %s to %s with query %s', async (sourceSlug, targetSlug, query) => {
    const result = await mountAlias(`${source.replace(':slug', sourceSlug)}${query}`, true)
    expect(result.status).toBe(301)
    expect(result.location).toBe(`${target.replace(':slug', targetSlug)}${query}`)
  })

  it('accepts encoded static segments and a trailing slash', async () => {
    const path = source.replace('/c/', '/%63/').replace(':slug', 'week%3Fone').replace('/thank-you', '/thank-%79ou')
    const result = await mountAlias(`${path}/${search}`, true)
    expect(result.status).toBe(301)
    expect(result.location).toBe(`${target.replace(':slug', 'week%3Fone')}${search}`)
  })

  it.each([
    ['week%23one', 'week%23one', ''],
    ['%20north%252Fsouth%2B%20', 'north%252Fsouth%2B', search]
  ])('preserves encoded paths and query bytes in the browser for %s', async (sourceSlug, targetSlug, query) => {
    const result = await mountAlias(`${source.replace(':slug', sourceSlug)}${query}#fragment?ignored`, false)
    expect(result.clientPath).toBe(`${target.replace(':slug', targetSlug)}${query}`)
  })
})
