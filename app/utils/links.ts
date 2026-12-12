/**
 * Checks whether a URL target is an absolute HTTP(S) destination.
 */
export const isExternalHref = (target: string) => {
  return /^https?:\/\//.test(target)
}
