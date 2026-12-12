import type { VNode } from 'vue'
import type { RouteLocationNormalizedLoaded } from 'vue-router'

export default defineNuxtPlugin((nuxtApp) => {
  const { isEnabled, trackPageView } = useGoogleAnalytics()

  if (!isEnabled()) {
    return
  }

  const router = useRouter()
  const error = useError()
  const startedRoutes = new WeakMap<VNode, RouteLocationNormalizedLoaded>()
  let pendingRoute: RouteLocationNormalizedLoaded | undefined
  let finishedRoute: RouteLocationNormalizedLoaded | undefined
  let errorRoute: RouteLocationNormalizedLoaded | undefined

  const isPageMounted = (route: RouteLocationNormalizedLoaded) => {
    // A query or fragment change can replace the VNode during pending setup.
    // The mounted page's Nuxt RouteProvider carries its current route in that case.
    const provider = route.matched.at(-1)?.instances.default?.$parent?.$props

    return provider && 'route' in provider && provider.route === route
  }

  const headEntry = useHead({}, {
    onRendered() {
      if (!pendingRoute || nuxtApp.isHydrating || pendingRoute !== router.currentRoute.value) {
        return
      }

      if (pendingRoute !== errorRoute && pendingRoute !== finishedRoute && !isPageMounted(pendingRoute)) {
        return
      }

      const { fullPath } = pendingRoute
      pendingRoute = undefined
      nuxtApp.runWithContext(() => trackPageView(fullPath, document.title))
    }
  })

  const requestHeadRender = () => {
    if (pendingRoute) {
      // Request a head render even when the new URL has the same head entries.
      headEntry.patch({})
    }
  }

  nuxtApp.hook('app:suspense:resolve', () => {
    if (error.value) {
      errorRoute = router.currentRoute.value
    }

    requestHeadRender()
  })
  nuxtApp.hook('page:start', (page) => {
    if (page) {
      startedRoutes.set(page, router.currentRoute.value)
    }
  })
  nuxtApp.hook('page:finish', (page) => {
    if (page) {
      const route = startedRoutes.get(page)

      if (route === router.currentRoute.value) {
        finishedRoute = route
      }
    }

    requestHeadRender()
  })
  nuxtApp.hook('page:transition:finish', () => nextTick(requestHeadRender))

  watch(error, (currentError) => {
    errorRoute = currentError ? router.currentRoute.value : undefined

    if (currentError) {
      requestHeadRender()
    }
  }, { flush: 'post' })

  router.afterEach(async (to, _from, failure) => {
    if (failure) {
      return
    }

    pendingRoute = to

    // A reused page updates its route prop without a new page:finish hook.
    await nextTick()

    if (pendingRoute === to) {
      requestHeadRender()
    }
  })
})
