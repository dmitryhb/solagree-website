import { legalNavItems } from '#shared/data/legal-navigation'
import { publishedArticles } from '#shared/data/resource-content'
import { buildSitemapRoutes } from '#shared/sitemap/sitemap-routes'

export { getArticleSitemapRoutes } from '#shared/sitemap/sitemap-routes'

export const sitemapRoutes = buildSitemapRoutes(legalNavItems, publishedArticles)
