import type { RouteLocationNormalizedLoaded } from 'vue-router'

export default defineNuxtPlugin((nuxtApp) => {
  const { isEnabled, trackPageView } = useGoogleAnalytics()

  if (!isEnabled()) {
    return
  }

  const router = useRouter()
  let pendingRoute: RouteLocationNormalizedLoaded | undefined
  let readyRoute: RouteLocationNormalizedLoaded | undefined

  const headEntry = useHead({}, {
    onRendered() {
      if (!pendingRoute || pendingRoute !== readyRoute || pendingRoute !== router.currentRoute.value) {
        return
      }

      const { fullPath } = pendingRoute
      pendingRoute = undefined
      nuxtApp.runWithContext(() => trackPageView(fullPath, document.title))
    }
  })

  const onPageReady = (route: RouteLocationNormalizedLoaded) => {
    readyRoute = route

    if (pendingRoute === route) {
      // Request a head render even when the new URL has the same head entries.
      headEntry.patch({})
    }
  }

  nuxtApp.hook('app:suspense:resolve', () => onPageReady(router.currentRoute.value))
  nuxtApp.hook('page:finish', (page) => {
    const route = router.currentRoute.value

    if (!nuxtApp.isHydrating && page && page.type === route.matched.at(-1)?.components?.default) {
      onPageReady(route)
    }
  })

  watch(useError(), (error) => {
    if (error && !nuxtApp.isHydrating) {
      onPageReady(router.currentRoute.value)
    }
  }, { flush: 'post' })

  router.afterEach(async (to, _from, failure) => {
    if (failure) {
      return
    }

    pendingRoute = to

    // NuxtPage reuses the rendered page for query, fragment and trailing-slash changes.
    if (readyRoute && to.path.replace(/\/+$/, '') === readyRoute.path.replace(/\/+$/, '')) {
      await nextTick()

      if (pendingRoute === to && router.currentRoute.value === to) {
        onPageReady(to)
      }
    }
  })
})
