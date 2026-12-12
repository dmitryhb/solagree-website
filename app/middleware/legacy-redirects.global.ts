import { findLegacyRedirectTarget } from '~/utils/legacy-redirects'

export default defineNuxtRouteMiddleware((to) => {
  const redirectTarget = findLegacyRedirectTarget(to.path)

  if (redirectTarget === undefined) {
    return undefined
  }

  return navigateTo(redirectTarget, { redirectCode: 301 })
})
