// Client-side (router middleware) redirects for legacy paths that resolve to
// app pages. /site-map is intentionally absent: it targets the /sitemap.xml
// server route, which the Vue router cannot navigate to, so nginx performs that
// redirect server-side (see config/nginx/legacy-redirects.conf).
export const exactLegacyRedirects: Record<string, string> = {
  '/about': '/about-us',
  '/accessibility': '/legal/accessibility',
  '/author': '/faq',
  '/be-a-part-of-the-future-with-us-for-lawyers-mediators-and-cdfa-professionals': '/attorneys',
  '/category': '/faq',
  '/comments/feed': '/faq',
  '/disclaimer': '/legal/terms-of-service',
  '/feed': '/faq',
  '/frequently-asked-questions': '/faq',
  '/privacy-policy': '/legal/privacy-policy',
  '/tag': '/faq',
  '/terms-of-service': '/legal/terms-of-service',
  '/the-solagree-method-vs-traditional-divorce': '/#how-it-works',
  '/the-solagree-process': '/#how-it-works',
  '/webinars-and-events': '/webinar',
  '/wilmington-divorce-family-law-office': '/contact/',
  '/wilmington-divorce-mediation': '/contact/'
}

export const prefixLegacyRedirects: Array<readonly [string, string]> = [
  ['/category/', '/faq'],
  ['/author/', '/faq'],
  ['/tag/', '/faq']
]
