import { afterEach, expect, it, vi } from 'vitest'
import { toValue, type MaybeRef } from 'vue'
import { useSolagreeSeo } from '../app/composables/useSolagreeSeo'

afterEach(() => vi.unstubAllGlobals())

it.each([
  ['dev', undefined, 'index, follow'],
  ['production', false, 'index, follow'],
  ['production', true, 'noindex, nofollow'],
  ['staging', undefined, 'noindex, nofollow'],
  ['staging', false, 'noindex, nofollow']
] as const)('sets robots for %s with noIndex %s', (deploymentEnvironment, noIndex, expected) => {
  const useSeoMeta = vi.fn<(meta: { robots: MaybeRef<string> }) => void>()
  vi.stubGlobal('useSeoMeta', useSeoMeta)
  vi.stubGlobal('useHead', vi.fn())
  vi.stubGlobal('useRoute', () => ({ path: '/webinars' }))
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { siteUrl: 'https://www.solagree.com', deploymentEnvironment } }))

  useSolagreeSeo({ title: 'Webinars', description: 'Public event catalogue', noIndex })

  expect(toValue(useSeoMeta.mock.calls[0]?.[0].robots)).toBe(expected)
})
