import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import type { ComputedRef } from 'vue'
import AboutFounderVideoSection from '../app/components/about/AboutFounderVideoSection.vue'
import { useSolagreeSeo } from '../app/composables/useSolagreeSeo'
import { solagreeVimeoVideos } from '../app/data/video-embeds'
import CdfaWebinarView from '../app/pages/webinar/cdfa/view.vue'
import AttorneyWebinarView from '../app/pages/webinar/view.vue'

enableAutoUnmount(afterEach)
afterEach(() => vi.unstubAllGlobals())

const global = {
  directives: { appear: () => {} },
  stubs: {
    NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
    SiteFooter: true
  }
}

it('defaults the public marketing iframe to strict-origin-when-cross-origin', () => {
  const wrapper = mount(AboutFounderVideoSection, { global })
  const frame = wrapper.get('iframe')
  expect(frame.attributes('src')).toBe(solagreeVimeoVideos.about.src)
  expect(frame.attributes('referrerpolicy')).toBe('strict-origin-when-cross-origin')
})

const webinarViews = [
  ['/webinar/view', AttorneyWebinarView, solagreeVimeoVideos.attorneyWebinar, '/attorney-application'],
  ['/webinar/cdfa/view', CdfaWebinarView, solagreeVimeoVideos.cdfaWebinar, '/cdfa-application']
] as const

it.each(webinarViews)('%s opts out of indexing', (path, page) => {
  const useSeoMeta = vi.fn<(_: { robots: ComputedRef<string> }) => void>()
  vi.stubGlobal('useRoute', () => ({ path }))
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { siteUrl: 'https://www.solagree.com' } }))
  vi.stubGlobal('useHead', vi.fn())
  vi.stubGlobal('useSeoMeta', useSeoMeta)
  vi.stubGlobal('useSolagreeSeo', useSolagreeSeo)

  mount(page, { global })

  expect(useSeoMeta.mock.calls[0]?.[0].robots.value).toBe('noindex, nofollow')
})

it.each(webinarViews)('%s serves its public video and partner application link', (path, page, video, joinTo) => {
  vi.stubGlobal('useSolagreeSeo', vi.fn())

  const wrapper = mount(page, { global })
  const frame = wrapper.get('iframe')
  expect(frame.attributes('src'), path).toBe(video.src)
  expect(frame.attributes('title')).toBe(video.title)
  expect(frame.attributes('referrerpolicy')).toBe('strict-origin-when-cross-origin')
  expect(wrapper.get('.webinar-join-prompt__cta').attributes('href')).toBe(joinTo)
})
