function decodePathSegment(segment: string) {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

function matchRequestAlias(path: string) {
  const match = /^\/([^/]+)\/([^/]+)(?:\/([^/]+))?\/?$/.exec(path)
  if (!match) return

  const [, family = '', slug = '', page = ''] = match
  const subpage = decodePathSegment(page).toLowerCase()
  if (decodePathSegment(family).toLowerCase() !== 'c' || (subpage && subpage !== 'thank-you')) return

  return { slug: decodePathSegment(slug), suffix: subpage ? '/thank-you' : '' }
}

export function useLegacyConsultRedirect(suffix: '' | '/thank-you' = '') {
  const route = useRoute()
  const event = useRequestEvent()
  const requestUrl = event?.node.req.url
  const fullPath = requestUrl ?? route.fullPath
  const query = fullPath.match(/^[^?#]*(\?[^#]*)/)?.[1] ?? ''

  // H3 and Nitro normalize the URL before Vue Router sees it. In particular,
  // an encoded question mark can hide the thank-you suffix from the router.
  const requestAlias = requestUrl ? matchRequestAlias(requestUrl.split(/[?#]/, 1)[0] ?? '') : undefined
  const slug = requestAlias?.slug ?? String(route.params.slug || '')
  const path = `/meet/${encodeURIComponent(slug.trim())}${requestAlias?.suffix ?? suffix}`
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
