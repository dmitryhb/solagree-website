import { isExternalHref } from '~/utils/links'

// An invalid campaign parameter must not prevent a visitor from requesting a consult.
export const sanitizeReferralCode = (raw: unknown): string | null => {
  const value = Array.isArray(raw) ? raw.find(item => typeof item === 'string' && item.trim()) : raw
  if (typeof value !== 'string') return null

  const code = value.trim().toLowerCase().replace(/\s+/g, '-')
  return /^[a-z0-9][a-z0-9_-]{1,79}$/.test(code) ? code : null
}

/**
 * Appends the public `ref` query value to same-site links when one is present.
 */
export const appendReferralToHref = (href: string, refValue: string | null): string => {
  if (!refValue || isExternalHref(href) || href.startsWith('mailto:') || href.startsWith('tel:')) {
    return href
  }

  const [pathWithQuery = href, hash = ''] = href.split('#')
  const [path, query = ''] = pathWithQuery.split('?')
  const searchParams = new URLSearchParams(query)

  searchParams.set('ref', refValue)

  const queryString = searchParams.toString()
  const hashString = hash ? `#${hash}` : ''

  return `${path}${queryString ? `?${queryString}` : ''}${hashString}`
}
