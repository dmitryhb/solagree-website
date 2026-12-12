import { legalNavItems } from '#shared/data/legal-navigation'
import { publishedArticles } from '#shared/data/resource-content'
import { buildSitemapRoutes } from '#shared/sitemap/sitemap-routes'
import { renderSitemapXml } from '#shared/sitemap/sitemap-xml'

const sitemapRoutes = buildSitemapRoutes(legalNavItems, publishedArticles)

export default defineEventHandler((event) => {
  const runtimeConfig = useRuntimeConfig(event)

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600, s-maxage=86400')

  return renderSitemapXml(sitemapRoutes, runtimeConfig.public.siteUrl)
})
