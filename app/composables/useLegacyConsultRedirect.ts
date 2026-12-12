export function useLegacyConsultRedirect(suffix: '' | '/thank-you' = '') {
  const route = useRoute()
  const event = useRequestEvent()
  const fullPath = event?.node.req.url ?? route.fullPath
  const query = fullPath.match(/^[^?#]*(\?[^#]*)/)?.[1] ?? ''
  const slug = String(route.params.slug || '').trim()
  const path = `/meet/${encodeURIComponent(slug)}${suffix}`
  const destination = `${path}${query}`

  if (!event) {
    // Nuxt re-encodes string paths on the client. Pass the encoded slug and
    // serialized query directly to Vue Router.
    return useRouter().push(destination)
  }

  // Nuxt's server redirect serializes Location through URL, which encodes
  // literal apostrophes in the query and drops an empty query delimiter.
  if (query === '?' || query.includes("'")) {
    const url = new URL(useRouter().resolve(path).href, 'http://localhost')
    useResponseHeader('Location').value = `${url.pathname.replace(/^\/{2,}/, '/')}${query}`
    setResponseStatus(event, 301)
    return
  }

  return navigateTo(destination, { redirectCode: 301 })
}
