import { exactLegacyRedirects, prefixLegacyRedirects } from '../data/legacy-redirect-table.ts'

const normalizeLegacyPath = (path: string) => {
  if (path === '/') {
    return path
  }

  return path.replace(/\/+$/, '')
}

export const findLegacyRedirectTarget = (path: string): string | undefined => {
  const normalizedPath = normalizeLegacyPath(path)
  const exactRedirect = exactLegacyRedirects[normalizedPath]

  if (exactRedirect !== undefined) {
    return exactRedirect === path ? undefined : exactRedirect
  }

  return prefixLegacyRedirects.find(([prefix]) => path.startsWith(prefix))?.[1]
}
