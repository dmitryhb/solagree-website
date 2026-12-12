import type { ResourceArticle } from '../types/resource-content'
import type { SitemapRoute } from './types'

const publicRoutes: SitemapRoute[] = [
  { path: '/webinars', changefreq: 'weekly', priority: 0.7 },
  { path: '/military-divorce', changefreq: 'monthly', priority: 0.7 },
  { path: '/divorce-special-needs-children', changefreq: 'monthly', priority: 0.7 },
  {
    path: '/',
    changefreq: 'weekly',
    priority: 1
  },
  {
    path: '/quiz',
    changefreq: 'monthly',
    priority: 0.8
  },
  {
    path: '/webinar',
    changefreq: 'monthly',
    priority: 0.7
  },
  {
    path: '/webinar/cdfa',
    changefreq: 'monthly',
    priority: 0.7
  },
  {
    path: '/webinar/view',
    changefreq: 'monthly',
    priority: 0.6
  },
  {
    path: '/webinar/cdfa/view',
    changefreq: 'monthly',
    priority: 0.6
  },
  {
    path: '/attorneys',
    changefreq: 'monthly',
    priority: 0.7
  },
  {
    path: '/cdfa',
    changefreq: 'monthly',
    priority: 0.7
  },
  {
    path: '/attorney-application',
    changefreq: 'monthly',
    priority: 0.7
  },
  {
    path: '/cdfa-application',
    changefreq: 'monthly',
    priority: 0.7
  },
  {
    path: '/contact',
    changefreq: 'monthly',
    priority: 0.6
  },
  {
    path: '/about-us',
    changefreq: 'monthly',
    priority: 0.6
  },
  {
    path: '/faq',
    changefreq: 'monthly',
    priority: 0.6
  },
  {
    path: '/blog',
    changefreq: 'weekly',
    priority: 0.7
  },
  {
    path: '/news',
    changefreq: 'weekly',
    priority: 0.7
  }
]

/** Builds sitemap records only from public internal articles. */
export const getArticleSitemapRoutes = (articles: readonly ResourceArticle[]): SitemapRoute[] => articles.map(article => ({
  path: `/blog/${article.slug}`,
  changefreq: 'monthly',
  priority: 0.6
}))

/** Combines the public route allowlist with legal pages and published articles in sitemap order. */
export const buildSitemapRoutes = (
  legalNavItems: readonly { to: string }[],
  publishedArticles: readonly ResourceArticle[]
): readonly SitemapRoute[] => {
  const legalRoutes: SitemapRoute[] = legalNavItems.map(item => ({
    path: item.to,
    changefreq: 'yearly',
    priority: 0.4
  }))

  return [
    ...publicRoutes.map(route => ({ ...route })),
    ...legalRoutes,
    ...getArticleSitemapRoutes(publishedArticles)
  ]
}
