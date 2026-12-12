import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, Suspense } from 'vue'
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
  it.each([
    ['basic-slug', 'basic-slug', ''],
    ['%20north%2Fsouth%3F%20', 'north%2Fsouth%3F', '?ref=one%26two&ref=three&empty=&tag&from=redirect%23hash&name=two+words']
  ])('preserves the redirect status and URL for %s', async (sourceSlug, targetSlug, search) => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: source, component: page },
        { path: target, component: { render: () => null } }
      ]
    })
    const route = router.resolve(`${source.replace(':slug', sourceSlug)}${search}`)
    const targetPath = target.replace(':slug', targetSlug)
    const navigateTo = vi.fn(async (to: RouteLocationRaw) => router.resolve(to))
    vi.stubGlobal('computed', computed)
    vi.stubGlobal('navigateTo', navigateTo)
    vi.stubGlobal('useRoute', () => route)

    mount(defineComponent({ render: () => h(Suspense, null, { default: () => h(page) }) }))
    await flushPromises()

    expect(navigateTo).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ path: targetPath }), { redirectCode: 301 })
    const destination = await navigateTo.mock.results[0]?.value
    expect(destination?.fullPath).toBe(`${targetPath}${search}`)
  })
})
